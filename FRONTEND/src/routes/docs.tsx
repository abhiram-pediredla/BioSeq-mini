import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/AppShell";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Documentation — BioSeq-Mini" },
      { name: "description", content: "How to use BioSeq-Mini: input formats, results and tools." },
      { property: "og:title", content: "Documentation — BioSeq-Mini" },
      { property: "og:description", content: "Guides for the BioSeq-Mini workspace." },
    ],
  }),
  component: Docs,
});

const SECTIONS = [
  {
    h: "Getting started",
    p: "Open the Sequence Analyzer, paste DNA or RNA (optionally with FASTA headers), then select Analyze sequence. The analyzer sends the sequence to the BioSeq Mini API and displays its detailed report.",
  },
  {
    h: "Supported formats",
    p: "Raw nucleotide strings or FASTA with header lines. Accepted bases are A, T, G and C for DNA, or A, U, G and C for RNA. Do not mix T and U in one sequence; ambiguous bases such as N are not accepted.",
  },
  {
    h: "Reading results",
    p: "The report includes sequence length, nucleotide counts and percentages, GC/AT content and skew, GC windows, all 16 dinucleotide counts, aligned complementary strands, reverse complement, transcription, 64-codon usage, forward-frame codon annotations and translations in all six reading frames. Select Download PDF to save the complete report with BioSeq-Mini branding and a generated timestamp in the document and filename.",
  },
  {
    h: "Demo mode",
    p: "Analyzer reports are computed from the submitted sequence by the live backend. Overview metrics, saved history, general visualizations, and Sequence Tools previews still use demonstration or placeholder content.",
  },
];

function Docs() {
  return (
    <div>
      <PageHeader
        title="Documentation"
        description="Everything you need to work with sequences in BioSeq-Mini."
      />
      <div className="panel divide-y divide-border">
        {SECTIONS.map((s, i) => (
          <div key={s.h} className="flex gap-6 p-6">
            <span className="font-mono text-xs text-cyan">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <h3 className="font-medium">{s.h}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.p}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
