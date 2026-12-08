// Static demonstration content for the overview and visualization pages.

export const EXAMPLE_SEQUENCE =
  "ATGGCTAGCTAGGCTTACGGATCCGATCGATCGTAGCTAGCTAGGCGCGCTATATCGGCATGCATCGATCGGCTAGCTAACGTTAGC";

export const DEMO_RESULT = {
  length: 1248,
  gc: 52.4,
  at: 47.6,
  counts: { A: 318, T: 336, G: 322, C: 272 },
  complement:
    "TACCGATCGATCCGAATGCCTAGGCTAGCTAGCATCGATCGATCCGCGCGATATAGCCGTACGTAGCTAGCCGATCGATTGCAATCG",
  reverseComplement:
    "GCTAACGTTAGCTAGCCGATCGATGCATGCCGATATAGCGCGCCTAGCTAGCTACGATCGATCGGATCCGTAAGCCTAGCTAGCCAT",
  rna: "AUGGCUAGCUAGGCUUACGGAUCCGAUCGAUCGUAGCUAGCUAGGCGCGCUAUAUCGGCAUGCAUCGAUCGGCUAGCUAACGUUAGC",
  protein: {
    "+1": "MASKAYGSDRS*LASRRAISACIDRLANVS",
    "+2": "WLARLTDPIDRS*LGALYRHAS IGS*LTL",
    "+3": "GLGLRIRSIVASLGRYIGMHRSAS*RE",
  } as Record<string, string>,
};

export const STATS = [
  { label: "Total Analyses", value: "128", delta: "+12 this week" },
  { label: "Sequences Processed", value: "86", delta: "+5 this week" },
  { label: "Average GC Content", value: "52.4%", delta: "±1.8% variance" },
  { label: "Last Analysis", value: "2 hours ago", delta: "BRCA1 fragment" },
];

export const GC_WINDOWS = Array.from({ length: 24 }, (_, i) => ({
  window: `${i * 50}`,
  gc: Math.round((48 + Math.sin(i / 2.2) * 9 + ((i * 37) % 7) - 3) * 10) / 10,
}));

export const LENGTHS = [
  { name: "BRCA1-f", length: 1248 },
  { name: "TP53-ex4", length: 864 },
  { name: "16S rRNA", length: 1542 },
  { name: "GFP", length: 717 },
  { name: "lacZ-α", length: 438 },
  { name: "INS", length: 333 },
];
