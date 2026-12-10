# BioSeq Mini API

Install the backend dependencies from the project root:

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

Install `backend\requirements-dev.txt` instead when running the tests.

Start the API from the project root:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --reload-dir backend --host 127.0.0.1 --port 8000
```

The frontend API base URL defaults to `http://127.0.0.1:8000` in local
development. Production builds use same-origin API paths, routed to this
service by the root `vercel.json`; set `VITE_API_BASE_URL` only when
intentionally targeting a different API origin.

FASTA files can be submitted as UTF-8 text to `POST /analyze-fasta?filename=<name>`.
Supported extensions are `.fasta`, `.fa`, `.fna`, and `.fas`; files are limited to
1 MiB to bound detailed analysis output size. The response includes each sequence's
identifier, description, independent analysis, and the total record and nucleotide
counts. DNA and RNA records are validated independently, including mixed T/U and
unsupported nucleotide symbols. The analyzer page supports drag-and-drop or file
browsing and provides per-record analysis, combined PDF, and CSV exports.

Successful DNA/RNA and FASTA analyses are stored in the local SQLite database
`backend/analysis_history.sqlite3`. Use `GET /history` to list records and
`GET /history/{analysis_id}` to retrieve a record with its computed result.
Invalid sequence submissions are retained with a `Failed` status and error
message. Set `BIOSEQ_HISTORY_DB_PATH` to use a different database path.

Analysis and history requests require a valid 64-character session token in
`X-Analysis-Session`; the frontend generates one automatically. History
endpoints only return records belonging to that token. Configure
`BIOSEQ_CORS_ORIGINS` to a comma-separated allowlist of exact frontend origins
when deploying, and use persistent storage for `BIOSEQ_HISTORY_DB_PATH`.
`BIOSEQ_TRUSTED_PROXY_IPS` is an optional comma-separated list of exact proxy
peer IPs; only those peers may supply the client IP through `X-Real-IP`.

The in-process firewall limits API routes to 60 requests per minute per client
IP and limits analysis request bodies to 1 MiB. It is a basic safeguard, not a
replacement for a hosting-provider WAF, shared rate limiting, or user
authentication. SQLite and the limiter are intended for a single backend
instance.
