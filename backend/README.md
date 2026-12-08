# BioSeq Mini API

Install the backend dependencies from the project root:

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

Start the API from the project root:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --reload-dir backend --host 127.0.0.1 --port 8000
```

The frontend analyzer uses this API at `http://127.0.0.1:8000/analyze`.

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
