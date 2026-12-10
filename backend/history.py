import hashlib
import json
import os
import secrets
import sqlite3
import tempfile
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator


def _database_path() -> Path:
    configured_path = os.environ.get("BIOSEQ_HISTORY_DB_PATH")
    if configured_path:
        return Path(configured_path)
    if os.environ.get("VERCEL") == "1":
        return Path(tempfile.gettempdir()) / "analysis_history.sqlite3"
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
                public_id TEXT,
                owner_hash TEXT,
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
        columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(analyses)").fetchall()
        }
        if "public_id" not in columns:
            connection.execute("ALTER TABLE analyses ADD COLUMN public_id TEXT")
        if "owner_hash" not in columns:
            connection.execute("ALTER TABLE analyses ADD COLUMN owner_hash TEXT")
        legacy_rows = connection.execute(
            "SELECT id FROM analyses WHERE public_id IS NULL OR public_id = ''"
        ).fetchall()
        for row in legacy_rows:
            connection.execute(
                "UPDATE analyses SET public_id = ? WHERE id = ?",
                (_new_analysis_id(), row["id"]),
            )
        connection.execute(
            "CREATE UNIQUE INDEX IF NOT EXISTS idx_analyses_public_id ON analyses(public_id)"
        )
        with connection:
            yield connection
    finally:
        connection.close()


def _new_analysis_id() -> str:
    return f"BSQ-{secrets.token_hex(24)}"


def _owner_hash(owner_token: str) -> str:
    return hashlib.sha256(owner_token.encode("ascii")).hexdigest()


def _record_from_row(row: sqlite3.Row, include_analysis: bool = False) -> dict[str, Any]:
    record: dict[str, Any] = {
        "id": row["public_id"],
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


def create_analysis_record(
    name: str, sequence_length: int | None, owner_token: str
) -> str:
    display_name = name.strip()[:200] or "Untitled sequence"
    created_at = datetime.now(timezone.utc).isoformat()
    analysis_id = _new_analysis_id()
    with _connect() as connection:
        connection.execute(
            """
            INSERT INTO analyses (public_id, owner_hash, name, sequence_length, created_at, status)
            VALUES (?, ?, ?, ?, ?, 'Processing')
            """,
            (
                analysis_id,
                _owner_hash(owner_token),
                display_name,
                sequence_length,
                created_at,
            ),
        )
    return analysis_id


def complete_analysis_record(analysis_id: str, analysis: dict[str, Any]) -> None:
    with _connect() as connection:
        cursor = connection.execute(
            """
            UPDATE analyses
            SET status = 'Completed', gc_content = ?, result_json = ?, error = NULL
            WHERE public_id = ?
            """,
            (
                analysis.get("gc_content"),
                json.dumps(analysis, separators=(",", ":"), ensure_ascii=False),
                analysis_id,
            ),
        )
        if cursor.rowcount != 1:
            raise LookupError(f"Analysis record not found: {analysis_id}")


def fail_analysis_record(analysis_id: str, error: str) -> None:
    with _connect() as connection:
        cursor = connection.execute(
            "UPDATE analyses SET status = 'Failed', error = ? WHERE public_id = ?",
            (error, analysis_id),
        )
        if cursor.rowcount != 1:
            raise LookupError(f"Analysis record not found: {analysis_id}")


def list_analysis_records(owner_token: str) -> list[dict[str, Any]]:
    with _connect() as connection:
        rows = connection.execute(
            """
            SELECT public_id, name, sequence_length, created_at, status, gc_content, error
            FROM analyses WHERE owner_hash = ?
            ORDER BY created_at DESC, id DESC
            """,
            (_owner_hash(owner_token),),
        ).fetchall()
    return [_record_from_row(row) for row in rows]


def get_analysis_record(analysis_id: str, owner_token: str) -> dict[str, Any] | None:
    with _connect() as connection:
        row = connection.execute(
            "SELECT * FROM analyses WHERE public_id = ? AND owner_hash = ?",
            (analysis_id, _owner_hash(owner_token)),
        ).fetchone()
    return _record_from_row(row, include_analysis=True) if row else None
