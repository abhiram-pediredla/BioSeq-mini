import os
import re
from typing import Any
from urllib.parse import urlsplit

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

if __package__:
    from .analyzer import analyze_dna
    from .fasta import MAX_FASTA_FILE_SIZE_BYTES, analyze_fasta, validate_fasta_filename
    from .firewall import ApiFirewallMiddleware, SecurityHeadersMiddleware
    from .history import (
        complete_analysis_record,
        create_analysis_record,
        fail_analysis_record,
        get_analysis_record,
        list_analysis_records,
    )
else:
    from analyzer import analyze_dna
    from fasta import MAX_FASTA_FILE_SIZE_BYTES, analyze_fasta, validate_fasta_filename
    from firewall import ApiFirewallMiddleware, SecurityHeadersMiddleware
    from history import (
        complete_analysis_record,
        create_analysis_record,
        fail_analysis_record,
        get_analysis_record,
        list_analysis_records,
    )

DEFAULT_CORS_ORIGINS = [
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "http://127.0.0.1:8081",
    "http://localhost:8081",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
]


def _cors_origins() -> list[str]:
    configured_origins = os.environ.get("BIOSEQ_CORS_ORIGINS")
    if configured_origins is None:
        return DEFAULT_CORS_ORIGINS
    origins = [
        origin.strip().rstrip("/")
        for origin in configured_origins.split(",")
        if origin.strip()
    ]
    if not origins or "*" in origins:
        raise ValueError("BIOSEQ_CORS_ORIGINS must contain explicit, non-wildcard origins.")
    for origin in origins:
        parsed_origin = urlsplit(origin)
        if (
            parsed_origin.scheme not in {"http", "https"}
            or not parsed_origin.netloc
            or parsed_origin.path
            or parsed_origin.query
            or parsed_origin.fragment
        ):
            raise ValueError(f"Invalid origin in BIOSEQ_CORS_ORIGINS: {origin}")
    return origins


app = FastAPI(
    title="BioSeq Mini API",
    description="DNA Sequence Analysis Platform",
    version="1.0.0"
)

app.add_middleware(
    ApiFirewallMiddleware,
    max_requests=60,
    window_seconds=60,
    max_body_bytes=MAX_FASTA_FILE_SIZE_BYTES,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Analysis-Session"],
)

app.add_middleware(SecurityHeadersMiddleware)


class DNARequest(BaseModel):
    sequence: str
    window_size: int = 50
    name: str = "Pasted sequence"


def require_analysis_session(
    x_analysis_session: str | None = Header(default=None, alias="X-Analysis-Session"),
) -> str:
    if x_analysis_session is None or re.fullmatch(r"[a-f0-9]{64}", x_analysis_session) is None:
        raise HTTPException(status_code=401, detail="A valid analysis session is required.")
    return x_analysis_session


@app.get("/history")
def analysis_history(owner_token: str = Depends(require_analysis_session)):
    return list_analysis_records(owner_token)


@app.get("/history/{analysis_id}")
def analysis_history_detail(
    analysis_id: str, owner_token: str = Depends(require_analysis_session)
):
    record = get_analysis_record(analysis_id, owner_token)
    if record is None:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return record

@app.get("/")
def home():
    return {
        "message": "Welcome to BioSeq Mini!",
        "status": "Backend is running"
    }

@app.post("/analyze")
def analyze(
    request: DNARequest, owner_token: str = Depends(require_analysis_session)
):
    raw_sequence = request.sequence.upper()
    record_id = create_analysis_record(request.name, len(raw_sequence), owner_token)
    try:
        if "T" in raw_sequence and "U" in raw_sequence:
            raise ValueError("A sequence cannot contain both T and U.")
        input_type = "RNA" if "U" in raw_sequence else "DNA"
        input_sequence = raw_sequence
        dna_sequence = raw_sequence.replace("U", "T")
        result = analyze_dna(dna_sequence, window_size=request.window_size)
    except ValueError as error:
        fail_analysis_record(record_id, str(error))
        raise HTTPException(status_code=400, detail=str(error)) from error

    analysis: dict[str, Any] = {
        **result,
        "input_type": input_type,
        "input_sequence": input_sequence,
        "analysis_id": record_id,
    }
    complete_analysis_record(record_id, analysis)
    return analysis


@app.post("/analyze-fasta")
async def analyze_fasta_file(
    request: Request,
    filename: str,
    owner_token: str = Depends(require_analysis_session),
):
    try:
        validate_fasta_filename(filename)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    content_length = request.headers.get("content-length")
    oversized = False
    if content_length is not None:
        try:
            declared_size = int(content_length)
        except ValueError as error:
            raise HTTPException(status_code=400, detail="Invalid Content-Length header.") from error
        if declared_size < 0:
            raise HTTPException(status_code=400, detail="Invalid Content-Length header.")
        oversized = declared_size > MAX_FASTA_FILE_SIZE_BYTES

    chunks: list[bytes] = []
    total_size = 0
    async for chunk in request.stream():
        total_size += len(chunk)
        if total_size > MAX_FASTA_FILE_SIZE_BYTES:
            oversized = True
            chunks.clear()
        elif not oversized:
            chunks.append(chunk)

    if oversized:
        raise HTTPException(
            status_code=413,
            detail=f"FASTA file exceeds the {MAX_FASTA_FILE_SIZE_BYTES // (1024 * 1024)} MB upload limit.",
        )

    try:
        contents = b"".join(chunks).decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise HTTPException(status_code=400, detail="FASTA file must be UTF-8 text.") from error

    try:
        sequences = analyze_fasta(contents)
    except ValueError as error:
        record_id = create_analysis_record(filename, None, owner_token)
        fail_analysis_record(record_id, str(error))
        raise HTTPException(status_code=400, detail=str(error)) from error

    for sequence in sequences:
        result = sequence["analysis"]
        if not isinstance(result, dict):
            raise TypeError("FASTA analysis returned an invalid result.")
        record_name = " ".join(
            part for part in (str(sequence["id"]), str(sequence["description"])) if part
        )
        record_id = create_analysis_record(record_name, int(result["length"]), owner_token)
        result["sequence_id"] = sequence["id"]
        result["sequence_description"] = sequence["description"]
        result["analysis_id"] = record_id
        complete_analysis_record(record_id, result)
        sequence["analysis_id"] = record_id

    return {
        "filename": filename,
        "sequence_count": len(sequences),
        "total_nucleotides": sum(item["analysis"]["length"] for item in sequences),
        "sequences": sequences,
    }