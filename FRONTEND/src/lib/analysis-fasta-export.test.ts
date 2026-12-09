import { describe, expect, it } from "vitest";
import type { AnalysisResult, FastaSequenceAnalysis } from "@/lib/analysis-types";
import { createFastaAnalysisPdf, serializeFastaAnalysisCsv } from "@/lib/analysis-fasta-export";

const analysis: AnalysisResult = {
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
  dinucleotide_counts: {
    AA: 0,
    AT: 1,
    AG: 0,
    AC: 0,
    TA: 0,
    TT: 0,
    TG: 1,
    TC: 0,
    GA: 0,
    GT: 0,
    GG: 0,
    GC: 0,
    CA: 0,
    CT: 0,
    CG: 0,
    CC: 0,
  },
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
  codon_usage: { ATG: 1 },
  reading_frames: {
    "+1": { protein: "M", codon_count: 1, start_count: 1, stop_count: 0 },
    "+2": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
    "+3": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
    "-1": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
    "-2": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
    "-3": { protein: "", codon_count: 0, start_count: 0, stop_count: 0 },
  },
};

const records: FastaSequenceAnalysis[] = [
  {
    id: "duplicate",
    description: 'first, "description"',
    header: 'duplicate first, "description"',
    analysis,
  },
  {
    id: "duplicate",
    description: "second record",
    header: "duplicate second record",
    analysis,
  },
];

describe("FASTA analysis exports", () => {
  it("serializes every record and escapes CSV metadata", () => {
    const csv = serializeFastaAnalysisCsv(records);

    expect(csv).toContain('"first, ""description"""');
    expect(csv.split("\r\n").length).toBe(3);
    expect(csv).toContain("six_frame_translation");
    expect(csv).toContain("GC_windows");
  });

  it("neutralizes spreadsheet formulas in untrusted FASTA metadata", () => {
    const csv = serializeFastaAnalysisCsv([
      {
        ...records[0],
        id: '=HYPERLINK("https://example.invalid","click")',
        description: " @SUM(A1:A2)",
      },
    ]);

    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain("' @SUM");
  });

  it("creates a combined PDF without collapsing duplicate identifiers", () => {
    const { pdf, filename } = createFastaAnalysisPdf(
      records,
      "sample.fasta",
      new Date("2026-11-26T18:14:00.405Z"),
    );

    expect(filename).toBe("BioSeq-Mini_sample_Combined_Analysis_2026-11-26T18-14-00-405Z.pdf");
    expect(pdf.output("arraybuffer").byteLength).toBeGreaterThan(0);
    expect(pdf.getNumberOfPages()).toBeGreaterThan(1);
  });
});
