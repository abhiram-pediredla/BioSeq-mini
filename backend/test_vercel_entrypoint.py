import subprocess
import sys
import unittest
from pathlib import Path


class VercelEntrypointTests(unittest.TestCase):
    def test_api_imports_from_service_root(self) -> None:
        backend_directory = Path(__file__).parent
        result = subprocess.run(
            [sys.executable, "-c", "import main; print(main.app.title)"],
            cwd=backend_directory,
            capture_output=True,
            text=True,
            check=False,
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("BioSeq Mini API", result.stdout)


if __name__ == "__main__":
    unittest.main()
