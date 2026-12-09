import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type ReactNode } from "react";
import { Loader2, Upload, X } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/AppShell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AnalysisResult, Nucleotide } from "@/lib/analysis-types";
import { getAnalysisSessionHeaders } from "@/lib/analysis-session";
import { API_BASE_URL } from "@/lib/analysis-api";

export const Route = createFileRoute("/visualizations")({
  head: () => ({
    meta: [
      { title: "Visualizations — BioSeq-Mini" },
      {
        name: "description",
        content: "GC distribution, nucleotide composition and sequence length charts.",
      },
      { property: "og:title", content: "Visualizations — BioSeq-Mini" },
      {
        property: "og:description",
        content: "Scientific data visualization workspace for DNA sequences.",
      },
    ],
  }),
  component: Viz,
});

const API_URL = `${API_BASE_URL}/analyze`;
const MAX_UPLOAD_SIZE_BYTES = 1024 * 1024;
const WINDOW_SIZES = [50, 100, 200] as const;
type WindowSize = (typeof WINDOW_SIZES)[number];
type VisualizationResult = Pick<
  AnalysisResult,
  "length" | "gc_content" | "counts" | "percentages" | "gc_windows"
>;

const tip = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: "var(--muted-foreground)" },
  itemStyle: { color: "var(--foreground)" },
};
const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false };
const BASE_INFO: { base: Nucleotide; name: string; color: string }[] = [
  { base: "A", name: "Adenine", color: "var(--nuc-a)" },
  { base: "T", name: "Thymine", color: "var(--nuc-t)" },
  { base: "G", name: "Guanine", color: "var(--nuc-g)" },
  { base: "C", name: "Cytosine", color: "var(--nuc-c)" },
];

function Card({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="panel p-5">
      <div className="font-medium">{title}</div>
      <div className="mb-4 text-xs text-muted-foreground">{sub}</div>
      <div className="h-72">{children}</div>
    </div>
  );
}

function Viz() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sequence, setSequence] = useState("");
  const [fileName, setFileName] = useState("");
  const [windowSize, setWindowSize] = useState<WindowSize>(50);
  const [analysis, setAnalysis] = useState<VisualizationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const composition = analysis
    ? BASE_INFO.map(({ base, name, color }) => ({
        base,
        name,
        color,
        count: analysis.counts[base],
        percentage: analysis.percentages[base],
      }))
    : [];

  async function runAnalysis(requestedWindowSize: WindowSize = windowSize) {
    setError("");
    setAnalysis(null);

    const normalizedSequence = sequence.replace(/\s/g, "").toUpperCase();
    if (!normalizedSequence) {
      setError("Enter a DNA sequence or upload a sequence file.");
      return;
    }
    if (!/^[ATGC]+$/.test(normalizedSequence)) {
      setError("DNA sequences can contain only A, T, G, and C.");
      return;
    }

    setSequence(normalizedSequence);
    setLoading(true);
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAnalysisSessionHeaders() },
        body: JSON.stringify({
          sequence: normalizedSequence,
          window_size: requestedWindowSize,
        }),
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const detail =
          typeof body === "object" && body !== null && "detail" in body ? body.detail : undefined;
        throw new Error(
          typeof detail === "string" ? detail : "The sequence analysis service returned an error.",
        );
      }

      const result = (await response.json()) as VisualizationResult;
      setAnalysis(result);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not reach the sequence analysis service.",
      );
    } finally {
      setLoading(false);
    }
  }

  function changeWindowSize(value: string) {
    const nextSize = WINDOW_SIZES.find((size) => String(size) === value);
    if (!nextSize) return;
    setWindowSize(nextSize);
    if (analysis) void runAnalysis(nextSize);
  }

  async function loadSequenceFile(file: File | undefined) {
    setError("");
    setAnalysis(null);
    setFileName("");
    if (!file) return;
    if (!/\.(txt|fasta|fa|fna|fas)$/i.test(file.name)) {
      setError("Choose a .txt, .fasta, .fa, .fna, or .fas sequence file.");
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setError("Sequence files must be 1 MB or smaller.");
      return;
    }

    try {
      const contents = (await file.text()).replace(/^\uFEFF/, "");
      const lines = contents.split(/\r?\n/);
      const headers = lines.filter((line) => line.startsWith(">"));
      if (headers.length > 1) {
        setError("Upload one sequence at a time; this file contains multiple FASTA records.");
        return;
      }
      const sequenceText = lines.filter((line) => !line.startsWith(">")).join("\n");
      setSequence(sequenceText);
      setFileName(file.name);
    } catch (error) {
      setError(
        error instanceof Error
          ? `Could not read the file: ${error.message}`
          : "Could not read the file.",
      );
    }
  }

  function clearSequence() {
    setFileName("");
    setSequence("");
    setAnalysis(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 03 · Visualize"
        title="Visualizations"
        description="Explore sequence properties through interactive scientific charts."
      />

      <section className="panel mb-4 space-y-4 p-5" aria-label="Sequence input">
        <div>
          <h2 className="font-medium">Analyze a DNA sequence</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Paste DNA bases or upload one sequence as .txt or single-record FASTA (maximum 1 MB).
          </p>
        </div>
        <textarea
          value={sequence}
          onChange={(event) => {
            setSequence(event.target.value);
            setFileName("");
            setAnalysis(null);
            setError("");
            if (fileInputRef.current) fileInputRef.current.value = "";
          }}
          aria-label="DNA sequence"
          placeholder="Paste a DNA sequence (A, T, G, C)"
          rows={4}
          className="w-full resize-y rounded-md border border-border bg-background/60 p-3 font-mono text-sm outline-none focus:border-primary"
        />
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.fasta,.fa,.fna,.fas"
            className="sr-only"
            aria-label="Upload DNA sequence file"
            onChange={(event) => {
              void loadSequenceFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload />
            Upload sequence
          </Button>
          {fileName && (
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              {fileName}
              <button
                type="button"
                onClick={clearSequence}
                disabled={loading}
                aria-label="Remove uploaded sequence"
                className="rounded p-1 hover:bg-secondary"
              >
                <X className="size-3.5" />
              </button>
            </span>
          )}
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span>GC window</span>
            <Select value={String(windowSize)} onValueChange={changeWindowSize}>
              <SelectTrigger className="w-28" aria-label="GC sliding window size">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WINDOW_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} bp
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={clearSequence}
          >
            <X />
            Clear
          </Button>
          <Button type="button" disabled={loading} onClick={() => void runAnalysis()}>
            {loading ? (
              <>
                <Loader2 className="animate-spin motion-reduce:animate-none" />
                Analyzing…
              </>
            ) : (
              "Analyze sequence"
            )}
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {loading && (
          <p role="status" className="text-xs text-muted-foreground" aria-live="polite">
            Calculating GC distribution and nucleotide composition…
          </p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          title="GC content distribution"
          sub={
            analysis
              ? `Sliding window · ${Math.min(windowSize, analysis.length)} bp · 50% overlap · ${analysis.gc_windows.length} regions`
              : `Sliding window · ${windowSize} bp · 50% overlap`
          }
        >
          {analysis ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analysis.gc_windows} margin={{ left: -20, right: 12, bottom: 8 }}>
                <defs>
                  <linearGradient id="gc-distribution" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--cyan)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--cyan)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="start"
                  {...axis}
                  label={{ value: "Region start (bp)", position: "insideBottom", offset: -4 }}
                />
                <YAxis domain={[0, 100]} unit="%" {...axis} />
                <Tooltip
                  {...tip}
                  formatter={(value: number) => [`${value.toFixed(2)}%`, "GC content"]}
                  labelFormatter={(start: number, payload) => {
                    const end = payload[0]?.payload.end;
                    return `Region ${start}–${end ?? start} bp`;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="gc_content"
                  name="GC content"
                  stroke="var(--cyan)"
                  strokeWidth={2}
                  fill="url(#gc-distribution)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChartMessage />
          )}
        </Card>

        <Card title="Nucleotide composition" sub="Counts per base in the analyzed sequence">
          {analysis ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip {...tip} />
                <Pie
                  data={composition}
                  dataKey="count"
                  nameKey="name"
                  innerRadius="58%"
                  outerRadius="85%"
                  paddingAngle={2}
                  stroke="var(--card)"
                  strokeWidth={2}
                >
                  {composition.map((base) => (
                    <Cell key={base.base} fill={base.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChartMessage />
          )}
        </Card>

        <Card title="Sequence statistics" sub="Measurements returned by the sequence analyzer">
          {analysis ? (
            <div className="grid h-full grid-cols-2 content-center gap-3">
              <Stat label="Sequence length" value={`${analysis.length.toLocaleString()} bp`} />
              <Stat label="Overall GC content" value={`${analysis.gc_content.toFixed(2)}%`} />
              <Stat label="GC window size" value={`${Math.min(windowSize, analysis.length)} bp`} />
              <Stat label="Analyzed regions" value={analysis.gc_windows.length.toLocaleString()} />
            </div>
          ) : (
            <EmptyChartMessage />
          )}
        </Card>

        <Card title="Nucleotide frequency" sub="Percentage of each base in the analyzed sequence">
          {analysis ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={composition} margin={{ top: 8, right: 12, bottom: 8 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="base" {...axis} />
                <YAxis domain={[0, 100]} unit="%" {...axis} />
                <Tooltip
                  {...tip}
                  cursor={false}
                  formatter={(value: number) => [`${value.toFixed(2)}%`, "Frequency"]}
                />
                <Bar dataKey="percentage" name="Frequency" radius={[4, 4, 0, 0]}>
                  {composition.map((base) => (
                    <Cell key={base.base} fill={base.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChartMessage />
          )}
        </Card>
      </div>
    </div>
  );
}

function EmptyChartMessage() {
  return (
    <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">
      Enter or upload a DNA sequence, then analyze it to see results.
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/50 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold text-foreground">{value}</p>
    </div>
  );
}
