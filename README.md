# BioSeq-Mini

BioSeq-Mini is a biotechnology learning and DNA/RNA sequence analysis web app.
The frontend is React, TypeScript, and TanStack Start; the backend is FastAPI
with SQLite used for local analysis history.

## Project layout

- `FRONTEND/` — web application and frontend tests
- `backend/` — FastAPI endpoints, sequence analysis, SQLite history, and backend tests

## Run locally (Windows)

Use two PowerShell terminals from the project root.

### Backend

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --reload-dir backend --host 127.0.0.1 --port 8000
```

### Frontend

```powershell
Set-Location FRONTEND
npm ci
npm run dev -- --host 127.0.0.1 --port 8080 --strictPort
```

Open <http://127.0.0.1:8080/>. The development servers bind to loopback
addresses and are intended for local development.

## API

- `GET /` — backend status
- `POST /analyze` — analyze a DNA or RNA sequence
- `POST /analyze-fasta?filename=<name>` — analyze a FASTA text upload
- `GET /history` — list analysis history
- `GET /history/{analysis_id}` — retrieve one analysis and its result

Analysis history is stored locally in `backend/analysis_history.sqlite3` by
default. Set `BIOSEQ_HISTORY_DB_PATH` to use a different local database path.
The database and its SQLite sidecar files are intentionally excluded from Git
because they may contain user analysis data.

## Tests

Run from the project root:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s backend -p "test_*.py"
```

Run frontend tests from `FRONTEND`:

```powershell
npm test
```

## Deployment note

This repository is prepared for source control, not yet a production security
certification. The current API has no user authentication or authorization and
the frontend API URLs are configured for local development. Review and configure
production hosting, API origins, access control, rate limits, and persistent
database storage before exposing the service publicly.
