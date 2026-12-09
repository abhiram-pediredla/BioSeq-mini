import os
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.main import app


class AnalysisHistoryAccessTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.database_override = patch.dict(
            os.environ,
            {"BIOSEQ_HISTORY_DB_PATH": os.path.join(self.temp_dir.name, "history.sqlite3")},
        )
        self.database_override.start()
        self.client = TestClient(app)
        self.owner_token = "a" * 64
        self.other_token = "b" * 64

    def tearDown(self) -> None:
        self.database_override.stop()
        self.temp_dir.cleanup()

    def test_analysis_and_history_require_a_valid_session_and_are_isolated(self) -> None:
        self.assertEqual(self.client.get("/history").status_code, 401)
        self.assertEqual(
            self.client.get(
                "/history", headers={"X-Analysis-Session": "not-a-session-token"}
            ).status_code,
            401,
        )

        response = self.client.post(
            "/analyze",
            headers={"X-Analysis-Session": self.owner_token},
            json={"sequence": "ATGC", "name": "private sequence"},
        )
        self.assertEqual(response.status_code, 200)
        analysis_id = response.json()["analysis_id"]

        owner_history = self.client.get(
            "/history", headers={"X-Analysis-Session": self.owner_token}
        )
        other_history = self.client.get(
            "/history", headers={"X-Analysis-Session": self.other_token}
        )
        other_detail = self.client.get(
            f"/history/{analysis_id}", headers={"X-Analysis-Session": self.other_token}
        )

        self.assertEqual(len(owner_history.json()), 1)
        self.assertEqual(owner_history.json()[0]["id"], analysis_id)
        self.assertEqual(other_history.json(), [])
        self.assertEqual(other_detail.status_code, 404)

    def test_cors_preflight_allows_session_header_for_local_frontend(self) -> None:
        response = self.client.options(
            "/analyze",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type,x-analysis-session",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["access-control-allow-origin"], "http://localhost:5173")
        self.assertIn(
            "x-analysis-session", response.headers["access-control-allow-headers"].lower()
        )
        self.assertEqual(response.headers["x-content-type-options"], "nosniff")


class ApiFirewallTests(unittest.TestCase):
    def test_upload_and_rate_limits_apply_to_analysis_routes(self) -> None:
        from fastapi import FastAPI

        from backend.firewall import ApiFirewallMiddleware, SecurityHeadersMiddleware

        test_app = FastAPI()
        test_app.add_middleware(
            ApiFirewallMiddleware,
            max_requests=2,
            window_seconds=60,
            max_body_bytes=4,
        )
        test_app.add_middleware(SecurityHeadersMiddleware)

        @test_app.post("/analyze")
        def analyze():
            return {"ok": True}

        @test_app.get("/other")
        def other():
            return {"ok": True}

        client = TestClient(test_app)
        oversized = client.post("/analyze", content="12345")
        self.assertEqual(oversized.status_code, 413)
        self.assertEqual(oversized.headers["x-content-type-options"], "nosniff")

        first = client.post("/analyze", content="1234")
        limited = client.post("/analyze", content="1")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(limited.status_code, 429)
        self.assertIn("retry-after", limited.headers)
        self.assertEqual(client.get("/other").status_code, 200)


if __name__ == "__main__":
    unittest.main()
