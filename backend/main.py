from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from .analyzer import analyze_dna
from .history import (
    complete_analysis_record,
    create_analysis_record,
    fail_analysis_record,
    get_analysis_record,
    list_analysis_records,
)
from .fasta import (
    MAX_FASTA_FILE_SIZE_BYTES,
    analyze_fasta,
    validate_fasta_filename,
)

app = FastAPI(
    title="BioSeq Mini API",
    description="DNA Sequence Analysis Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:8080",
        "http://localhost:8080",
        "http://127.0.0.1:8081",
        "http://localhost:8081",
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

class DNARequest(BaseModel):
    sequence: str
    window_size: int = 50
    name: str = "Pasted sequence"


@app.get("/history")
def analysis_history():
    return list_analysis_records()


@app.get("/history/{analysis_id}")
def analysis_history_detail(analysis_id: str):
    record = get_analysis_record(analysis_id)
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
def analyze(request: DNARequest):
    raw_sequence = request.sequence.upper()
    record_id = create_analysis_record(request.name, len(raw_sequence))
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
async def analyze_fasta_file(request: Request, filename: str):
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
        record_id = create_analysis_record(filename, None)
        fail_analysis_record(record_id, str(error))
        raise HTTPException(status_code=400, detail=str(error)) from error

    for sequence in sequences:
        result = sequence["analysis"]
        if not isinstance(result, dict):
            raise TypeError("FASTA analysis returned an invalid result.")
        record_name = " ".join(
            part for part in (str(sequence["id"]), str(sequence["description"])) if part
        )
        record_id = create_analysis_record(record_name, int(result["length"]))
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