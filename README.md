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
bun install --frozen-lockfile
bun run dev -- --host 127.0.0.1 --port 8080 --strictPort
```

Open <http://127.0.0.1:8080/>. The development servers bind to loopback
addresses and are intended for local development.

## API

- `GET /` — backend status
- `POST /analyze` — analyze a DNA or RNA sequence
- `POST /analyze-fasta?filename=<name>` — analyze a FASTA text upload
- `GET /history` — list analyses owned by the browser session
- `GET /history/{analysis_id}` — retrieve that session's analysis

Analysis history is stored locally in `backend/analysis_history.sqlite3` by
default. Set `BIOSEQ_HISTORY_DB_PATH` to use a different local database path.
The database and its SQLite sidecar files are intentionally excluded from Git
because they may contain user analysis data.

Every analysis and history request requires the frontend's random
`X-Analysis-Session` token. The frontend creates and stores a separate
cryptographically random token per browser origin; the backend stores only a
hash and scopes history to it. This is data isolation, not user accounts or
identity verification. Existing records created before this change remain in
the database but have no session owner, so they will not appear in the API.

The API firewall limits analysis/history routes to 60 requests per minute per
client IP, rejects analysis request bodies larger than 1 MiB, and adds basic
browser security headers. It uses in-process memory, so limits are per worker
and reset on restart. Do not treat it as a substitute for a managed WAF,
distributed rate limiter, authentication, or TLS.

## Tests

Run from the project root:

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
.\.venv\Scripts\python.exe -m unittest discover -s backend -p "test_*.py"
```

Run frontend tests from `FRONTEND`:

```powershell
bun run test
```

## GitHub and release

GitHub Actions audits dependencies and runs backend tests plus frontend tests,
lint, and production build on pushes to `main`, version tags, and pull requests.
Dependabot checks the Bun, Python, and GitHub Actions dependencies weekly.
Before publishing a release, confirm the CI checks pass, configure production
environment variables, and create a version tag (for example `v1.0.0`) with a
GitHub Release. Do not commit `.env` files, generated build output, or the
SQLite database.

## Online deployment

Deploy the frontend and backend as separate services:

1. **Frontend:** the current TanStack Start build targets a Cloudflare-compatible
   Nitro worker. Cloudflare Workers is the shortest path with the existing
   adapter. Other SSR hosts must support the generated Nitro target or the
   target must be changed. Set `VITE_API_BASE_URL` to the backend's HTTPS URL
   at build time (see `FRONTEND/.env.example`), then build with `bun run build`
   and deploy the prebuilt worker using `bunx nitro deploy --prebuilt`.
2. **Backend:** deploy FastAPI on a container-capable host or a managed Python
   ASGI service. Mount a persistent volume and set
   `BIOSEQ_HISTORY_DB_PATH` to a file on that volume; ephemeral disks lose
   history on redeploy. Configure `BIOSEQ_CORS_ORIGINS` to the exact public
   frontend origin and terminate TLS at the host or a trusted reverse proxy.
   See `backend/.env.example`.
3. **Scale and protect:** keep SQLite on one backend instance with a persistent
   volume. For multiple instances, move history to a managed database and use
   shared rate limiting. Add the hosting provider's WAF, request limits,
   monitoring, backups, and retention controls. If behind a trusted proxy,
   set `BIOSEQ_TRUSTED_PROXY_IPS` only for its actual peer IPs and configure it
   to overwrite `X-Real-IP`.

The browser session token isolates history between browser origins but is not
account authentication; do not use this deployment unchanged for sensitive or
regulated sequence data without identity, access-control, retention, and
security-review requirements appropriate to that data.
