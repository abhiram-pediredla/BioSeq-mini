from dataclasses import dataclass
from pathlib import PurePath

if __package__:
    from .analyzer import analyze_dna
else:
    from analyzer import analyze_dna

FASTA_EXTENSIONS = frozenset({".fasta", ".fa", ".fna", ".fas"})
MAX_FASTA_FILE_SIZE_BYTES = 1024 * 1024
FASTA_BASES = frozenset("ATGCU")


@dataclass(frozen=True)
class FastaRecord:
    sequence_id: str
    description: str
    header: str
    sequence: str


def validate_fasta_filename(filename: str) -> None:
    extension = PurePath(filename).suffix.lower()
    if extension not in FASTA_EXTENSIONS:
        supported = ", ".join(sorted(FASTA_EXTENSIONS))
        raise ValueError(f"Unsupported FASTA file extension. Use one of: {supported}.")


def validate_fasta_file_size(size: int) -> None:
    if size < 0:
        raise ValueError("Invalid FASTA file size.")
    if size > MAX_FASTA_FILE_SIZE_BYTES:
        limit_mb = MAX_FASTA_FILE_SIZE_BYTES // (1024 * 1024)
        raise ValueError(f"FASTA file exceeds the {limit_mb} MB upload limit.")


def parse_fasta(contents: str) -> list[FastaRecord]:
    if not contents.strip():
        raise ValueError("FASTA file is empty.")

    records: list[FastaRecord] = []
    current_header: str | None = None
    current_sequence: list[str] = []

    def finish_record() -> None:
        if current_header is None:
            return
        if not current_sequence:
            sequence_id = current_header.split(maxsplit=1)[0]
            raise ValueError(f"FASTA record '{sequence_id}' has no sequence data.")

        header_parts = current_header.split(maxsplit=1)
        sequence_id = header_parts[0]
        description = header_parts[1] if len(header_parts) > 1 else ""
        sequence = "".join(current_sequence).upper()
        invalid_base = next((base for base in sequence if base not in FASTA_BASES), None)
        if invalid_base is not None:
            raise ValueError(
                f"FASTA record '{sequence_id}' contains invalid nucleotide "
                f"'{invalid_base}'. Only A, T, G, C, or U are allowed."
            )
        if "T" in sequence and "U" in sequence:
            raise ValueError(
                f"FASTA record '{sequence_id}' contains both T and U; "
                "a sequence cannot mix DNA and RNA bases."
            )

        records.append(
            FastaRecord(
                sequence_id=sequence_id,
                description=description,
                header=current_header,
                sequence=sequence,
            )
        )

    for line_number, raw_line in enumerate(contents.splitlines(), start=1):
        line = raw_line.strip()
        if not line:
            continue
        if line.startswith(">"):
            finish_record()
            current_header = line[1:].strip()
            if not current_header:
                raise ValueError(f"FASTA header on line {line_number} is missing an identifier.")
            current_sequence = []
            continue
        if current_header is None:
            raise ValueError(
                f"Expected a FASTA header beginning with '>' before sequence data "
                f"on line {line_number}."
            )
        current_sequence.extend(line.split())

    finish_record()
    if not records:
        raise ValueError("FASTA file contains no sequence records.")
    return records


def analyze_fasta(contents: str) -> list[dict[str, object]]:
    analyzed_records: list[dict[str, object]] = []
    for record in parse_fasta(contents):
        input_type = "RNA" if "U" in record.sequence else "DNA"
        dna_sequence = record.sequence.replace("U", "T") if input_type == "RNA" else record.sequence
        analysis = analyze_dna(dna_sequence)
        analysis["input_type"] = input_type
        analysis["input_sequence"] = record.sequence
        analyzed_records.append(
            {
                "id": record.sequence_id,
                "description": record.description,
                "header": record.header,
                "analysis": analysis,
            }
        )
    return analyzed_records
