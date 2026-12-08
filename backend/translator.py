BASES = "TCAG"
AMINO = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG"

CODON_TABLE = {}
i = 0
for b1 in BASES:
    for b2 in BASES:
        for b3 in BASES:
            CODON_TABLE[b1 + b2 + b3] = AMINO[i]
            i += 1


def transcribe(dna):
    return dna.replace("T", "U")


def translate_frame(dna, frame):
    protein = ""
    for i in range(frame, len(dna) - 2, 3):
        codon = dna[i:i + 3]
        protein += CODON_TABLE.get(codon, "X")
    return protein