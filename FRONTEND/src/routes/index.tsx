import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Microscope } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — BioSeq-Mini" },
      {
        name: "description",
        content: "Analyze DNA and RNA sequences, from base composition to six-frame translation.",
      },
      { property: "og:title", content: "Overview — BioSeq-Mini" },
      {
        property: "og:description",
        content: "Analyze DNA and RNA sequences, from base composition to six-frame translation.",
      },
    ],
  }),
  component: Overview,
});

const REPORT_SECTIONS = [
  {
    number: "01",
    title: "Composition",
    description: "Base frequencies, GC and AT content, nucleotide skew, and dinucleotide counts.",
  },
  {
    number: "02",
    title: "Strand context",
    description:
      "Complementary and reverse-complement strands, transcription, and sliding GC windows.",
  },
  {
    number: "03",
    title: "Reading frames",
    description: "Codon usage and translated peptides across all six reading frames.",
  },
];

const ANALYSIS_STEPS = [
  {
    number: "01",
    title: "Paste a sequence",
    description: "Enter DNA, RNA, or FASTA-formatted input.",
  },
  {
    number: "02",
    title: "Validate and analyze",
    description: "The analyzer checks the input before calculating sequence features.",
  },
  {
    number: "03",
    title: "Review the report",
    description: "Explore charts, strand context, codons, and translated frames.",
  },
];

function Overview() {
  return (
    <div className="space-y-12">
      <section className="panel grid gap-10 p-6 sm:p-8 lg:grid-cols-[1.4fr_0.8fr] lg:items-center lg:p-10">
        <div>
          <div className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-cyan">
            BioSeq-Mini / Sequence workbench
          </div>
          <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-5xl">
            Sequence data,
            <br className="hidden sm:block" /> made interpretable.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
            Analyze DNA and RNA from base composition through six-frame translation, with the
            underlying measurements kept in view.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Button asChild size="lg">
              <Link to="/analyzer">
                <Microscope /> Open sequence analyzer
              </Link>
            </Button>
            <Link
              to="/docs"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Read the documentation <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Analysis workflow
          </p>
          <ol className="divide-y divide-border">
            {ANALYSIS_STEPS.map((step) => (
              <li key={step.number} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                <span className="pt-0.5 font-mono text-xs text-cyan">{step.number}</span>
                <div>
                  <h2 className="text-sm font-medium">{step.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyan">
              Analysis output
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">
              One sequence. A detailed report.
            </h2>
          </div>
          <p className="max-w-md text-sm text-muted-foreground">
            Explore the measurements behind each result, from nucleotide balance to translated
            proteins.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {REPORT_SECTIONS.map((section) => (
            <article key={section.number} className="panel p-5">
              <span className="font-mono text-xs text-cyan">{section.number}</span>
              <h3 className="mt-4 text-base font-semibold">{section.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {section.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
