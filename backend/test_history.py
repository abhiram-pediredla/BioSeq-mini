import os
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from backend.history import (
    complete_analysis_record,
    create_analysis_record,
    fail_analysis_record,
    get_analysis_record,
    list_analysis_records,
)


class AnalysisHistoryStorageTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.database_override = patch.dict(
            os.environ,
            {"BIOSEQ_HISTORY_DB_PATH": os.path.join(self.temp_dir.name, "history.sqlite3")},
        )
        self.database_override.start()

    def tearDown(self) -> None:
        self.database_override.stop()
        self.temp_dir.cleanup()

    def test_vercel_can_write_history_to_a_temporary_database(self) -> None:
        database_path = Path(self.temp_dir.name) / "analysis_history.sqlite3"
        with patch.dict(
            os.environ,
            {"BIOSEQ_HISTORY_DB_PATH": "", "VERCEL": "1"},
        ), patch("backend.history.tempfile.gettempdir", return_value=self.temp_dir.name):
            record_id = create_analysis_record("Vercel sequence", 4, "a" * 64)

        self.assertTrue(database_path.exists())
        self.assertRegex(record_id, r"^BSQ-[a-f0-9]{48}$")

    def test_completed_analysis_is_listed_and_detail_keeps_actual_result(self) -> None:
        owner_token = "a" * 64
        record_id = create_analysis_record("sample gene", 4, owner_token)
        analysis = {
            "sequence": "ATGC",
            "length": 4,
            "gc_content": 50.0,
            "complement": "TACG",
        }

        complete_analysis_record(record_id, analysis)

        self.assertRegex(record_id, r"^BSQ-[a-f0-9]{48}$")
        self.assertEqual(list_analysis_records(owner_token)[0]["name"], "sample gene")
        self.assertEqual(list_analysis_records(owner_token)[0]["status"], "Completed")
        self.assertEqual(list_analysis_records(owner_token)[0]["gc_content"], 50.0)
        self.assertEqual(get_analysis_record(record_id, owner_token)["analysis"], analysis)
        self.assertEqual(list_analysis_records("b" * 64), [])
        self.assertIsNone(get_analysis_record(record_id, "b" * 64))

    def test_failed_analysis_keeps_error_without_fabricating_result(self) -> None:
        owner_token = "a" * 64
        record_id = create_analysis_record("invalid sequence", 4, owner_token)
        fail_analysis_record(record_id, "Unsupported nucleotide.")

        record = get_analysis_record(record_id, owner_token)
        self.assertEqual(record["status"], "Failed")
        self.assertEqual(record["error"], "Unsupported nucleotide.")
        self.assertIsNone(record["analysis"])

    def test_unknown_or_malformed_id_does_not_match_a_record(self) -> None:
        self.assertIsNone(get_analysis_record("not-an-analysis-id", "a" * 64))
        self.assertIsNone(get_analysis_record("BSQ-999999", "a" * 64))

    def test_legacy_rows_are_preserved_but_not_exposed_to_new_sessions(self) -> None:
        legacy_path = os.path.join(self.temp_dir.name, "history.sqlite3")
        connection = sqlite3.connect(legacy_path)
        try:
            connection.execute(
                """
                CREATE TABLE analyses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    sequence_length INTEGER,
                    created_at TEXT NOT NULL,
                    status TEXT NOT NULL,
                    gc_content REAL,
                    result_json TEXT,
                    error TEXT
                )
                """
            )
            connection.execute(
                """
                INSERT INTO analyses (name, sequence_length, created_at, status)
                VALUES ('legacy sequence', 4, '2026-01-01T00:00:00+00:00', 'Completed')
                """
            )
            connection.commit()
        finally:
            connection.close()

        self.assertEqual(list_analysis_records("a" * 64), [])
        connection = sqlite3.connect(legacy_path)
        try:
            row = connection.execute(
                "SELECT name, public_id, owner_hash FROM analyses WHERE id = 1"
            ).fetchone()
        finally:
            connection.close()
        self.assertEqual(row[0], "legacy sequence")
        self.assertRegex(row[1], r"^BSQ-[a-f0-9]{48}$")
        self.assertIsNone(row[2])


if __name__ == "__main__":
    unittest.main()
