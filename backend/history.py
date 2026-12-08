import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator


def _database_path() -> Path:
    configured_path = os.environ.get("BIOSEQ_HISTORY_DB_PATH")
    if configured_path:
        return Path(configured_path)
    return Path(__file__).with_name("analysis_history.sqlite3")


@contextmanager
def _connect() -> Iterator[sqlite3.Connection]:
    path = _database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=5)
    try:
        connection.row_factory = sqlite3.Row
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                sequence_length INTEGER,
                created_at TEXT NOT NULL,
                status TEXT NOT NULL CHECK (status IN ('Completed', 'Processing', 'Failed')),
                gc_content REAL,
                result_json TEXT,
                error TEXT
            )
            """
        )
        with connection:
            yield connection
    finally:
        connection.close()


def _analysis_id(row_id: int) -> str:
    return f"BSQ-{row_id:06d}"


def _row_id(analysis_id: str) -> int | None:
    prefix = "BSQ-"
    if not analysis_id.startswith(prefix):
        return None
    try:
        row_id = int(analysis_id[len(prefix) :])
    except ValueError:
        return None
    return row_id if row_id > 0 else None


def _record_from_row(row: sqlite3.Row, include_analysis: bool = False) -> dict[str, Any]:
    record: dict[str, Any] = {
        "id": _analysis_id(row["id"]),
        "name": row["name"],
        "length": row["sequence_length"],
        "gc_content": row["gc_content"],
        "date": row["created_at"],
        "status": row["status"],
        "error": row["error"],
    }
    if include_analysis:
        record["analysis"] = json.loads(row["result_json"]) if row["result_json"] else None
    return record


def create_analysis_record(name: str, sequence_length: int | None) -> str:
    display_name = name.strip()[:200] or "Untitled sequence"
    created_at = datetime.now(timezone.utc).isoformat()
    with _connect() as connection:
        cursor = connection.execute(
            """
            INSERT INTO analyses (name, sequence_length, created_at, status)
            VALUES (?, ?, ?, 'Processing')
            """,
            (display_name, sequence_length, created_at),
        )
        return _analysis_id(cursor.lastrowid)


def complete_analysis_record(analysis_id: str, analysis: dict[str, Any]) -> None:
    row_id = _row_id(analysis_id)
    if row_id is None:
        raise ValueError(f"Invalid analysis ID: {analysis_id}")
    with _connect() as connection:
        cursor = connection.execute(
            """
            UPDATE analyses
            SET status = 'Completed', gc_content = ?, result_json = ?, error = NULL
            WHERE id = ?
            """,
            (
                analysis.get("gc_content"),
                json.dumps(analysis, separators=(",", ":"), ensure_ascii=False),
                row_id,
            ),
        )
        if cursor.rowcount != 1:
            raise LookupError(f"Analysis record not found: {analysis_id}")


def fail_analysis_record(analysis_id: str, error: str) -> None:
    row_id = _row_id(analysis_id)
    if row_id is None:
        raise ValueError(f"Invalid analysis ID: {analysis_id}")
    with _connect() as connection:
        cursor = connection.execute(
            "UPDATE analyses SET status = 'Failed', error = ? WHERE id = ?",
            (error, row_id),
        )
        if cursor.rowcount != 1:
            raise LookupError(f"Analysis record not found: {analysis_id}")


def list_analysis_records() -> list[dict[str, Any]]:
    with _connect() as connection:
        rows = connection.execute(
            """
            SELECT id, name, sequence_length, created_at, status, gc_content, error
            FROM analyses
            ORDER BY created_at DESC, id DESC
            """
        ).fetchall()
    return [_record_from_row(row) for row in rows]


def get_analysis_record(analysis_id: str) -> dict[str, Any] | None:
    row_id = _row_id(analysis_id)
    if row_id is None:
        return None
    with _connect() as connection:
        row = connection.execute("SELECT * FROM analyses WHERE id = ?", (row_id,)).fetchone()
    return _record_from_row(row, include_analysis=True) if row else None
