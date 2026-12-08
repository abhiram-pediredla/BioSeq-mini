import os
import tempfile
import unittest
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

    def test_completed_analysis_is_listed_and_detail_keeps_actual_result(self) -> None:
        record_id = create_analysis_record("sample gene", 4)
        analysis = {
            "sequence": "ATGC",
            "length": 4,
            "gc_content": 50.0,
            "complement": "TACG",
        }

        complete_analysis_record(record_id, analysis)

        self.assertEqual(record_id, "BSQ-000001")
        self.assertEqual(list_analysis_records()[0]["name"], "sample gene")
        self.assertEqual(list_analysis_records()[0]["status"], "Completed")
        self.assertEqual(list_analysis_records()[0]["gc_content"], 50.0)
        self.assertEqual(get_analysis_record(record_id)["analysis"], analysis)

    def test_failed_analysis_keeps_error_without_fabricating_result(self) -> None:
        record_id = create_analysis_record("invalid sequence", 4)
        fail_analysis_record(record_id, "Unsupported nucleotide.")

        record = get_analysis_record(record_id)
        self.assertEqual(record["status"], "Failed")
        self.assertEqual(record["error"], "Unsupported nucleotide.")
        self.assertIsNone(record["analysis"])

    def test_unknown_or_malformed_id_does_not_match_a_record(self) -> None:
        self.assertIsNone(get_analysis_record("not-an-analysis-id"))
        self.assertIsNone(get_analysis_record("BSQ-999999"))


if __name__ == "__main__":
    unittest.main()
