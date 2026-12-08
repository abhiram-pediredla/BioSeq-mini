import { describe, expect, it } from "vitest";
import type { AnalysisResult } from "@/lib/analysis-types";
import { createAnalysisPdf } from "@/lib/analysis-pdf";

const bases = ["A", "T", "G", "C"] as const;
const codons = bases.flatMap((first) =>
  bases.flatMap((second) => bases.map((third) => `${first}${second}${third}`)),
);
const dinucleotides = Object.fromEntries(
  bases.flatMap((first) => bases.map((second) => [`${first}${second}`, 0])),
);
const codonUsage = Object.fromEntries(codons.map((codon) => [codon, codon === "ATG" ? 1 : 0]));

const result: AnalysisResult = {
  sequence: "ATG",
  input_sequence: "ATG",
  input_type: "DNA",
  length: 3,
  gc_content: 33.33,
  at_content: 66.67,
  gc_skew: 100,
  at_skew: 0,
  counts: { A: 1, T: 1, G: 1, C: 0 },
  percentages: { A: 33.33, T: 33.33, G: 33.33, C: 0 },
  complement: "TAC",
  reverse_complement: "CAT",
  transcribed_rna: "AUG",
  dinucleotide_counts: { ...dinucleotides, AT: 1, TG: 1 },
  gc_windows: [{ start: 1, end: 3, gc_content: 33.33 }],
  codons: [
    {
      position: 1,
      codon: "ATG",
      amino_acid: "M",
      amino_acid_name: "Methionine",
      is_start: true,
      is_stop: false,
    },
  ],
  codon_usage: codonUsage,
  reading_frames: {
    "+1": { protein: "M", codon_count: 1, start_count: 1, stop_count: 0 },
    "+2": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
    "+3": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
    "-1": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
    "-2": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
    "-3": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
  },
};

describe("Analysis PDF export", () => {
  it("creates a branded PDF with a timestamped filename", () => {
    const { pdf, filename } = createAnalysisPdf(result, new Date("2026-11-26T18:14:00.405Z"));
    const output = new TextDecoder().decode(new Uint8Array(pdf.output("arraybuffer")));

    expect(filename).toBe("BioSeq-Mini_DNA_Analysis_2026-11-26T18-14-00-405Z.pdf");
    expect(output).toContain("%PDF-");
    expect(output).toContain("BioSeq-Mini");
    expect(pdf.getNumberOfPages()).toBeGreaterThan(1);
  });
});
