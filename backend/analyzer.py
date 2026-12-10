from itertools import product

if __package__:
    from .translator import CODON_TABLE
else:
    from translator import CODON_TABLE

DNA_BASES = frozenset("ATGC")
COMPLEMENT_BASES = str.maketrans("ATGC", "TACG")
AMINO_ACID_NAMES = {
    "A": "Alanine",
    "C": "Cysteine",
    "D": "Aspartic acid",
    "E": "Glutamic acid",
    "F": "Phenylalanine",
    "G": "Glycine",
    "H": "Histidine",
    "I": "Isoleucine",
    "K": "Lysine",
    "L": "Leucine",
    "M": "Methionine",
    "N": "Asparagine",
    "P": "Proline",
    "Q": "Glutamine",
    "R": "Arginine",
    "S": "Serine",
    "T": "Threonine",
    "V": "Valine",
    "W": "Tryptophan",
    "Y": "Tyrosine",
    "*": "Stop",
}
CODONS = tuple("".join(bases) for bases in product("TCAG", repeat=3))
START_CODON = "ATG"
STOP_CODONS = frozenset({"TAA", "TAG", "TGA"})


def _analyze_reading_frames(
    sequence: str,
    reverse_complement: str,
) -> dict[str, dict[str, object]]:
    frames: dict[str, dict[str, object]] = {}
    for direction, strand in (("+", sequence), ("-", reverse_complement)):
        for offset in range(3):
            codons = [
                strand[position : position + 3]
                for position in range(offset, len(strand) - 2, 3)
            ]
            protein = "".join(CODON_TABLE[codon] for codon in codons)
            frame_name = f"{direction}{offset + 1}"
            frames[frame_name] = {
                "protein": protein,
                "codon_count": len(codons),
                "start_count": codons.count(START_CODON),
                "stop_count": sum(codon in STOP_CODONS for codon in codons),
            }
    return frames


def analyze_dna(sequence: str, window_size: int = 50) -> dict[str, object]:
    normalized = sequence.upper()
    if not normalized:
        raise ValueError("Sequence cannot be empty.")
    if any(base not in DNA_BASES for base in normalized):
        raise ValueError("Sequence must contain only A, T, G, and C.")
    if window_size not in {50, 100, 200}:
        raise ValueError("Window size must be 50, 100, or 200 bp.")

    length = len(normalized)
    counts = {base: normalized.count(base) for base in "ATGC"}
    percentages = {base: round(count * 100 / length, 2) for base, count in counts.items()}
    gc_count = counts["G"] + counts["C"]
    at_count = counts["A"] + counts["T"]
    gc_content = round(gc_count * 100 / length, 2)
    at_content = round(at_count * 100 / length, 2)
    gc_skew = round((counts["G"] - counts["C"]) * 100 / gc_count, 2) if gc_count else 0
    at_skew = round((counts["A"] - counts["T"]) * 100 / at_count, 2) if at_count else 0
    complement = normalized.translate(COMPLEMENT_BASES)
    reverse_complement = complement[::-1]

    dinucleotide_counts = {
        left + right: 0
        for left, right in product("ATGC", repeat=2)
    }
    for position in range(length - 1):
        dinucleotide = normalized[position : position + 2]
        dinucleotide_counts[dinucleotide] += 1

    codons = []
    for position in range(0, length - 2, 3):
        codon = normalized[position : position + 3]
        amino_acid = CODON_TABLE[codon]
        codons.append(
            {
                "position": position + 1,
                "codon": codon,
                "amino_acid": amino_acid,
                "amino_acid_name": AMINO_ACID_NAMES[amino_acid],
                "is_start": codon == START_CODON,
                "is_stop": codon in STOP_CODONS,
            }
        )

    codon_usage = {codon: 0 for codon in CODONS}
    for codon in (normalized[position : position + 3] for position in range(0, length - 2, 3)):
        codon_usage[codon] += 1

    actual_window_size = min(window_size, length)
    window_step = max(1, actual_window_size // 2)
    window_starts = list(range(0, length - actual_window_size + 1, window_step))
    final_window_start = length - actual_window_size
    if window_starts[-1] != final_window_start:
        window_starts.append(final_window_start)
    gc_windows = []
    for start in window_starts:
        window = normalized[start : start + actual_window_size]
        window_gc = window.count("G") + window.count("C")
        gc_windows.append(
            {
                "start": start + 1,
                "end": start + actual_window_size,
                "gc_content": round(window_gc * 100 / actual_window_size, 2),
            }
        )

    return {
        "type": "DNA",
        "sequence": normalized,
        "length": length,
        "gc_content": gc_content,
        "at_content": at_content,
        "gc_skew": gc_skew,
        "at_skew": at_skew,
        "counts": counts,
        "percentages": percentages,
        "complement": complement,
        "reverse_complement": reverse_complement,
        "transcribed_rna": normalized.replace("T", "U"),
        "dinucleotide_counts": dinucleotide_counts,
        "gc_windows": gc_windows,
        "codons": codons,
        "codon_usage": codon_usage,
        "reading_frames": _analyze_reading_frames(normalized, reverse_complement),
    }
