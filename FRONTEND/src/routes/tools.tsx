import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Percent,
  GitCompareArrows,
  Undo2,
  Repeat,
  Atom,
  Hash,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/app/AppShell";
import type { AnalysisResult } from "@/lib/analysis-types";
import { getAnalysisSessionHeaders } from "@/lib/analysis-session";
import { API_BASE_URL } from "@/lib/analysis-api";

export const Route = createFileRoute("/tools")({
  head: () => ({
    meta: [
      { title: "Sequence Tools — BioSeq-Mini" },
      {
        name: "description",
        content:
          "GC calculator, complement, reverse complement, transcription and translation tools.",
      },
      { property: "og:title", content: "Sequence Tools — BioSeq-Mini" },
      { property: "og:description", content: "A toolkit of focused DNA sequence utilities." },
    ],
  }),
  component: Tools,
});

const TOOLS = [
  {
    name: "GC Content Calculator",
    desc: "Measure the proportion of guanine and cytosine bases in a sequence.",
    icon: Percent,
    tag: "Composition",
  },
  {
    name: "DNA Complement Generator",
    desc: "Generate the complementary strand using Watson–Crick base pairing.",
    icon: GitCompareArrows,
    tag: "Transform",
  },
  {
    name: "Reverse Complement Generator",
    desc: "Produce the reverse complement read 5′ to 3′ on the opposite strand.",
    icon: Undo2,
    tag: "Transform",
  },
  {
    name: "DNA to RNA Converter",
    desc: "Transcribe a DNA coding strand into messenger RNA (T → U).",
    icon: Repeat,
    tag: "Transcription",
  },
  {
    name: "Protein Translator",
    desc: "Translate codons into an amino acid chain across reading frames.",
    icon: Atom,
    tag: "Translation",
  },
  {
    name: "Nucleotide Counter",
    desc: "Count occurrences of A, T, G and C and view their frequencies.",
    icon: Hash,
    tag: "Composition",
  },
];

const API_URL = `${API_BASE_URL}/analyze`;
type ToolAnalysis = Pick<
  AnalysisResult,
  | "length"
  | "gc_content"
  | "counts"
  | "percentages"
  | "complement"
  | "reverse_complement"
  | "transcribed_rna"
  | "reading_frames"
>;

function Tools() {
  const [active, setActive] = useState<(typeof TOOLS)[number] | null>(null);
  const [loading, setLoading] = useState(false);
  const [sequence, setSequence] = useState("");
  const [result, setResult] = useState<ToolAnalysis | null>(null);
  const [error, setError] = useState("");

  async function runTool() {
    if (!active || loading) return;
    setError("");
    setResult(null);

    const normalizedSequence = sequence.replace(/\s/g, "").toUpperCase();
    if (!normalizedSequence) {
      setError("Enter a DNA sequence to continue.");
      return;
    }
    if (!/^[ATGC]+$/.test(normalizedSequence)) {
      setError("DNA sequences can contain only A, T, G, and C.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAnalysisSessionHeaders() },
        body: JSON.stringify({ sequence: normalizedSequence }),
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const detail =
          typeof body === "object" && body !== null && "detail" in body ? body.detail : undefined;
        throw new Error(
          typeof detail === "string" ? detail : "The sequence analysis service returned an error.",
        );
      }

      const analysis = (await response.json()) as ToolAnalysis;
      setResult(analysis);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not reach the sequence analysis service.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 02 · Toolkit"
        title="Sequence Tools"
        description="Focused utilities for common DNA sequence operations."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {TOOLS.map((t, i) => (
          <div
            key={t.name}
            className="panel group flex flex-col p-6 transition-all hover:-translate-y-0.5 hover:border-primary/50 animate-fade-up"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="flex items-start justify-between">
              <div className="grid size-11 place-items-center rounded-lg border border-border bg-background/60 transition-colors group-hover:border-primary/50">
                <t.icon className="size-5 text-primary" />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                {t.tag}
              </span>
            </div>
            <h3 className="mt-5 font-semibold">{t.name}</h3>
            <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{t.desc}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-6 w-fit group-hover:border-primary/50"
              onClick={() => {
                setActive(t);
                setSequence("");
                setResult(null);
                setError("");
              }}
            >
              Open Tool <ArrowRight />
            </Button>
          </div>
        ))}
      </div>

      <Dialog
        open={!!active}
        onOpenChange={(open) => {
          if (!open) {
            setActive(null);
            setSequence("");
            setResult(null);
            setError("");
          }
        }}
      >
        <DialogContent className="border-border bg-card">
          <DialogHeader>
            <DialogTitle>{active?.name}</DialogTitle>
            <DialogDescription>{active?.desc}</DialogDescription>
          </DialogHeader>
          <textarea
            id="tool-sequence-input"
            value={sequence}
            onChange={(event) => setSequence(event.target.value)}
            aria-label="DNA sequence"
            placeholder="Paste a DNA sequence (A, T, G, C)"
            className="h-32 w-full resize-none rounded-md border border-border bg-background/60 p-3 font-mono text-sm outline-none focus:border-primary"
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button disabled={loading} onClick={() => void runTool()}>
            {loading ? (
              <>
                <Loader2 className="animate-spin" /> Running…
              </>
            ) : (
              "Run tool"
            )}
          </Button>
          {result && active && (
            <section
              aria-label="Tool result"
              aria-live="polite"
              className="max-h-80 space-y-3 overflow-y-auto rounded-lg border border-border bg-background/50 p-4"
            >
              <ToolResultView toolName={active.name} result={result} />
            </section>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ToolResultView({ toolName, result }: { toolName: string; result: ToolAnalysis }) {
  if (toolName === "GC Content Calculator") {
    return (
      <>
        <h3 className="text-sm font-semibold">GC content result</h3>
        <div className="grid grid-cols-2 gap-3">
          <ResultStat label="GC content" value={`${result.gc_content.toFixed(2)}%`} />
          <ResultStat label="Sequence length" value={`${result.length.toLocaleString()} nt`} />
          <ResultStat label="G + C bases" value={String(result.counts.G + result.counts.C)} />
        </div>
      </>
    );
  }

  if (toolName === "Nucleotide Counter") {
    return (
      <>
        <h3 className="text-sm font-semibold">
          Nucleotide counts · {result.length.toLocaleString()} bases
        </h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(["A", "T", "G", "C"] as const).map((base) => (
            <ResultStat
              key={base}
              label={base}
              value={`${result.counts[base]} · ${result.percentages[base].toFixed(2)}%`}
            />
          ))}
        </div>
      </>
    );
  }

  if (toolName === "Protein Translator") {
    return (
      <>
        <h3 className="text-sm font-semibold">Six-frame protein translation</h3>
        <div className="space-y-2">
          {Object.entries(result.reading_frames).map(([frame, readingFrame]) => (
            <div key={frame} className="rounded-md border border-border/70 p-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold">Frame {frame}</span>
                <span className="text-muted-foreground">{readingFrame.codon_count} codons</span>
              </div>
              <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                {readingFrame.protein || "No complete codons"}
              </p>
            </div>
          ))}
        </div>
      </>
    );
  }

  const output = {
    "DNA Complement Generator": {
      title: "Complementary DNA strand",
      sequence: result.complement,
    },
    "Reverse Complement Generator": {
      title: "Reverse complement · 5′ → 3′",
      sequence: result.reverse_complement,
    },
    "DNA to RNA Converter": {
      title: "Transcribed RNA",
      sequence: result.transcribed_rna,
    },
  }[toolName];

  if (!output) return null;
  return (
    <>
      <h3 className="text-sm font-semibold">{output.title}</h3>
      <p className="break-all font-mono text-sm text-cyan">{output.sequence}</p>
    </>
  );
}

function ResultStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/70 bg-card p-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 break-all font-mono text-sm font-medium">{value}</div>
    </div>
  );
}
