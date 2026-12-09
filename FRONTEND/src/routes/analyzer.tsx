import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, Dna, FileText, LoaderCircle, Upload, X } from "lucide-react";
import type {
  AnalysisResult,
  FastaAnalysisResponse,
  FastaSequenceAnalysis,
  Nucleotide,
} from "@/lib/analysis-types";
import { getAnalysisSessionHeaders } from "@/lib/analysis-session";
import { API_BASE_URL } from "@/lib/analysis-api";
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

export const Route = createFileRoute("/analyzer")({
  component: AnalyzerPage,
});

const API_URL = `${API_BASE_URL}/analyze`;
const FASTA_API_URL = `${API_BASE_URL}/analyze-fasta`;
const FASTA_EXTENSIONS = [".fasta", ".fa", ".fna", ".fas"];
const MAX_FASTA_FILE_SIZE_BYTES = 1024 * 1024;
const BASE_INFO = [
  { base: "A", name: "Adenine", color: "var(--nuc-a)" },
  { base: "T", name: "Thymine", color: "var(--nuc-t)" },
  { base: "G", name: "Guanine", color: "var(--nuc-g)" },
  { base: "C", name: "Cytosine", color: "var(--nuc-c)" },
] as const;
const chartTooltipStyle = {
  contentStyle: {
    backgroundColor: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    color: "#fff",
    fontSize: "12px",
  },
  itemStyle: { color: "#fff" },
  labelStyle: { color: "#fff" },
};
const INITIAL_SEQUENCE_BASES = 100;
const INITIAL_CODONS = 50;
const MIN_LOADING_DURATION_MS = 5000;

function AnalyzerPage() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfExportModule, setPdfExportModule] = useState<
    typeof import("@/lib/analysis-pdf") | null
  >(null);
  const [pdfError, setPdfError] = useState("");
  const [visibleBases, setVisibleBases] = useState(INITIAL_SEQUENCE_BASES);
  const [visibleCodons, setVisibleCodons] = useState(INITIAL_CODONS);
  const [expandedFrames, setExpandedFrames] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fastaFile, setFastaFile] = useState<File | null>(null);
  const [fastaHeaderPreview, setFastaHeaderPreview] = useState<{
    id: string;
    description: string;
  } | null>(null);
  const [fastaError, setFastaError] = useState("");
  const [fastaExportError, setFastaExportError] = useState("");
  const [fastaRecords, setFastaRecords] = useState<FastaSequenceAnalysis[]>([]);
  const [selectedFastaIndex, setSelectedFastaIndex] = useState(0);
  const [fastaExportModule, setFastaExportModule] = useState<
    typeof import("@/lib/analysis-fasta-export") | null
  >(null);
  const [fastaAnalyzing, setFastaAnalyzing] = useState(false);
  const [isDraggingFasta, setIsDraggingFasta] = useState(false);

  useEffect(() => {
    if (!result) return;

    let active = true;
    void import("@/lib/analysis-pdf")
      .then((module) => {
        if (active) setPdfExportModule(module);
      })
      .catch((error: unknown) => {
        if (active) {
          setPdfError(
            error instanceof Error ? error.message : "The PDF exporter could not be loaded.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [result]);

  useEffect(() => {
    if (fastaRecords.length === 0) return;

    let active = true;
    void import("@/lib/analysis-fasta-export")
      .then((module) => {
        if (active) setFastaExportModule(module);
      })
      .catch((error: unknown) => {
        if (active) {
          setFastaExportError(
            error instanceof Error ? error.message : "The FASTA export tools could not be loaded.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [fastaRecords]);

  async function selectFastaFile(file: File | undefined) {
    setFastaError("");
    setFastaExportError("");
    setFastaRecords([]);
    setFastaExportModule(null);
    setSelectedFastaIndex(0);
    setResult(null);
    if (!file) {
      setFastaFile(null);
      setFastaHeaderPreview(null);
      return;
    }

    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!FASTA_EXTENSIONS.includes(extension)) {
      setFastaFile(null);
      setFastaHeaderPreview(null);
      setFastaError("Unsupported file type. Choose a .fasta, .fa, .fna, or .fas file.");
      return;
    }
    if (file.size > MAX_FASTA_FILE_SIZE_BYTES) {
      setFastaFile(null);
      setFastaHeaderPreview(null);
      setFastaError("FASTA files must be 1 MB or smaller.");
      return;
    }

    setFastaFile(file);
    try {
      const contents = (await file.text()).replace(/^\uFEFF/, "");
      const headerLine = contents.split(/\r?\n/).find((line) => line.startsWith(">"));
      if (!headerLine) {
        setFastaHeaderPreview(null);
        return;
      }
      const header = headerLine.slice(1).trim();
      const [id = "", ...descriptionParts] = header.split(/\s+/);
      setFastaHeaderPreview({
        id: id || "Missing identifier",
        description: descriptionParts.join(" "),
      });
    } catch (error) {
      setFastaHeaderPreview(null);
      setFastaError(
        error instanceof Error
          ? `Could not read the selected file: ${error.message}`
          : "Could not read the selected file.",
      );
    }
  }

  function removeFastaFile() {
    setFastaFile(null);
    setFastaHeaderPreview(null);
    setFastaRecords([]);
    setFastaExportModule(null);
    setFastaError("");
    setFastaExportError("");
    setSelectedFastaIndex(0);
    setResult((current) => (current?.sequence_id ? null : current));
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function analyze() {
    setError("");
    setPdfError("");
    setPdfExportModule(null);
    setResult(null);
    setVisibleBases(INITIAL_SEQUENCE_BASES);
    setVisibleCodons(INITIAL_CODONS);
    setExpandedFrames([]);
    setFastaFile(null);
    setFastaHeaderPreview(null);
    setFastaRecords([]);
    setFastaExportModule(null);
    setFastaExportError("");
    setFastaAnalyzing(false);
    setSelectedFastaIndex(0);

    const clean = input
      .split("\n")
      .filter((line) => !line.startsWith(">"))
      .join("")
      .replace(/\s/g, "")
      .toUpperCase();

    if (!clean) {
      setError("Please enter a sequence.");
      return;
    }
    if (!/^[ATGCU]+$/.test(clean)) {
      setError("Only A, T, G, C (DNA) or A, U, G, C (RNA) are allowed.");
      return;
    }
    if (clean.includes("U") && clean.includes("T")) {
      setError("A sequence cannot contain both T and U.");
      return;
    }

    const inputType = clean.includes("U") ? "RNA" : "DNA";
    const sequenceName =
      input
        .split(/\r?\n/)
        .find((line) => line.startsWith(">"))
        ?.slice(1)
        .trim() || "Pasted sequence";
    const loadingStartedAt = Date.now();
    let analysisResult: AnalysisResult | null = null;
    setLoading(true);
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAnalysisSessionHeaders() },
        body: JSON.stringify({ sequence: clean, name: sequenceName }),
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const detail =
          typeof body === "object" && body !== null && "detail" in body ? body.detail : undefined;
        throw new Error(
          typeof detail === "string" ? detail : "The analysis service returned an error.",
        );
      }

      const data = (await response.json()) as AnalysisResult;
      analysisResult = {
        ...data,
        input_type: data.input_type ?? inputType,
        input_sequence: data.input_sequence ?? clean,
      };
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not reach the analysis backend.");
    } finally {
      const remainingLoadingTime = MIN_LOADING_DURATION_MS - (Date.now() - loadingStartedAt);
      if (remainingLoadingTime > 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, remainingLoadingTime));
      }
      setLoading(false);
    }
    if (analysisResult) {
      setResult(analysisResult);
    }
  }

  async function analyzeFasta() {
    if (!fastaFile || loading) return;
    setFastaError("");
    setFastaExportError("");
    setError("");
    setPdfError("");
    setResult(null);
    setVisibleBases(INITIAL_SEQUENCE_BASES);
    setVisibleCodons(INITIAL_CODONS);
    setExpandedFrames([]);
    setLoading(true);
    setFastaAnalyzing(true);

    try {
      const response = await fetch(
        `${FASTA_API_URL}?filename=${encodeURIComponent(fastaFile.name)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            ...getAnalysisSessionHeaders(),
          },
          body: fastaFile,
        },
      );
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const detail =
          typeof body === "object" && body !== null && "detail" in body ? body.detail : undefined;
        throw new Error(
          typeof detail === "string" ? detail : "The FASTA analysis service returned an error.",
        );
      }

      const payload = (await response.json()) as FastaAnalysisResponse;
      if (!Array.isArray(payload.sequences) || payload.sequences.length === 0) {
        throw new Error("The FASTA analysis service returned no sequence records.");
      }
      const records = payload.sequences.map(({ id, description, header, analysis }) => ({
        id,
        description,
        header,
        analysis: {
          ...analysis,
          sequence_id: id,
          sequence_description: description,
        },
      }));
      setFastaRecords(records);
      setSelectedFastaIndex(0);
      setResult(records[0]!.analysis);
    } catch (error) {
      setFastaError(
        error instanceof Error ? error.message : "Could not analyze the selected FASTA file.",
      );
    } finally {
      setLoading(false);
      setFastaAnalyzing(false);
    }
  }

  function selectFastaRecord(index: number) {
    const selected = fastaRecords[index];
    if (!selected) return;
    setSelectedFastaIndex(index);
    setResult(selected.analysis);
    setVisibleBases(INITIAL_SEQUENCE_BASES);
    setVisibleCodons(INITIAL_CODONS);
    setExpandedFrames([]);
    setPdfError("");
  }

  function downloadReport() {
    if (!result || !pdfExportModule || exportingPdf) return;
    setPdfError("");
    setExportingPdf(true);
    try {
      pdfExportModule.downloadAnalysisPdf(result);
    } catch (error) {
      setPdfError(error instanceof Error ? error.message : "The PDF report could not be created.");
    } finally {
      setExportingPdf(false);
    }
  }

  function downloadCombinedFastaPdf() {
    if (!fastaExportModule || !fastaFile || fastaRecords.length === 0) return;
    setFastaExportError("");
    try {
      fastaExportModule.downloadFastaAnalysisPdf(fastaRecords, fastaFile.name);
    } catch (error) {
      setFastaExportError(
        error instanceof Error ? error.message : "The combined FASTA PDF could not be created.",
      );
    }
  }

  function downloadFastaCsv() {
    if (!fastaExportModule || !fastaFile || fastaRecords.length === 0) return;
    setFastaExportError("");
    try {
      fastaExportModule.downloadFastaAnalysisCsv(fastaRecords, fastaFile.name);
    } catch (error) {
      setFastaExportError(
        error instanceof Error ? error.message : "The FASTA CSV could not be created.",
      );
    }
  }

  const isRNA = result?.input_type === "RNA";
  const displayBases = BASE_INFO.map(({ base, name, color }) => ({
    base: base === "T" && isRNA ? "U" : base,
    dnaBase: base,
    name: base === "T" && isRNA ? "Uracil" : name,
    color,
    count: result?.counts[base] ?? 0,
    percentage: result?.percentages[base] ?? 0,
  }));
  const dinucleotides = result
    ? Object.entries(result.dinucleotide_counts).sort(([left], [right]) =>
        left.localeCompare(right),
      )
    : [];
  const dinucleotideChartData = dinucleotides.map(([pair, count]) => ({
    pair: pair.replace(/T/g, isRNA ? "U" : "T"),
    count,
  }));
  const codonUsage = result
    ? Object.entries(result.codon_usage).sort(
        ([leftCodon, leftCount], [rightCodon, rightCount]) =>
          rightCount - leftCount || leftCodon.localeCompare(rightCodon),
      )
    : [];
  const translatedCodons = result?.codons.slice(0, visibleCodons) ?? [];
  const sequenceChunks = result
    ? Array.from({ length: Math.ceil(Math.min(visibleBases, result.length) / 10) }, (_, index) => {
        const start = index * 10;
        return {
          start,
          sequence: result.input_sequence.slice(start, start + 10),
          complement: result.complement.slice(start, start + 10),
        };
      })
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-bold">Sequence Analyzer</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Analyze DNA or RNA composition, base pairing, GC distribution, codons, and all six
          translation frames.
        </p>
      </div>

      <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Sequence input">
        <label htmlFor="sequence-input" className="text-sm font-medium">
          DNA or RNA sequence
        </label>
        <textarea
          id="sequence-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Paste a sequence, optionally with FASTA headers"
          rows={5}
          className="w-full rounded-md border bg-background p-3 font-mono text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={analyze}
            disabled={loading}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {loading ? (
              <>
                <LoaderCircle className="mr-2 inline size-4 animate-spin motion-reduce:animate-none" />
                Analyzing sequence…
              </>
            ) : (
              "Analyze sequence"
            )}
          </button>
          <button
            disabled={loading}
            onClick={() => {
              setInput("");
              setResult(null);
              setError("");
              setPdfError("");
              setPdfExportModule(null);
              setVisibleBases(INITIAL_SEQUENCE_BASES);
              setVisibleCodons(INITIAL_CODONS);
              setExpandedFrames([]);
              setFastaFile(null);
              setFastaHeaderPreview(null);
              setFastaRecords([]);
              setFastaExportModule(null);
              setFastaError("");
              setFastaExportError("");
              setSelectedFastaIndex(0);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            className="rounded-md border px-4 py-2 text-sm disabled:opacity-50"
          >
            Clear
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-4" aria-label="FASTA file upload">
        <div>
          <h2 className="text-sm font-semibold">Analyze a FASTA file</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Upload one FASTA file with one or more DNA or RNA records (maximum 1 MB).
          </p>
        </div>
        <input
          ref={fileInputRef}
          id="fasta-file-input"
          type="file"
          accept=".fasta,.fa,.fna,.fas"
          className="sr-only"
          onChange={(event) => {
            void selectFastaFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <div
          className={`rounded-lg border border-dashed p-5 text-center transition-colors ${
            isDraggingFasta ? "border-cyan bg-cyan/5" : "border-border bg-background/40"
          }`}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDraggingFasta(true);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsDraggingFasta(false);
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            setIsDraggingFasta(false);
            void selectFastaFile(event.dataTransfer.files[0]);
          }}
        >
          <Upload className="mx-auto size-6 text-cyan" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium">Drag and drop your FASTA file here</p>
          <p className="my-1 text-xs text-muted-foreground">or</p>
          <button
            type="button"
            className="rounded-md border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Browse files
          </button>
          <p className="mt-2 text-xs text-muted-foreground">.fasta · .fa · .fna · .fas</p>
        </div>
        {fastaFile && (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border/70 bg-background/40 p-3">
            <div className="flex min-w-0 items-start gap-3">
              <FileText className="mt-0.5 size-5 shrink-0 text-cyan" aria-hidden="true" />
              <div className="min-w-0">
                <p className="break-all text-sm font-medium">{fastaFile.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(fastaFile.size)}</p>
                {fastaHeaderPreview ? (
                  <p className="mt-1 break-words text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">First header:</span>{" "}
                    <span className="font-mono">{fastaHeaderPreview.id}</span>
                    {fastaHeaderPreview.description ? ` · ${fastaHeaderPreview.description}` : ""}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No FASTA header found in the preview.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={removeFastaFile}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors hover:bg-secondary disabled:opacity-50"
              aria-label="Remove FASTA file"
            >
              <X className="size-3.5" />
              Remove file
            </button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void analyzeFasta()}
            disabled={!fastaFile || loading}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            {fastaAnalyzing ? (
              <>
                <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
                Analyzing FASTA…
              </>
            ) : (
              "Analyze FASTA"
            )}
          </button>
          <span className="text-xs text-muted-foreground">
            Each sequence is validated and analyzed independently.
          </span>
        </div>
        {fastaError && (
          <p role="alert" className="text-sm text-red-500">
            {fastaError}
          </p>
        )}
      </section>

      {loading && (
        <section
          className="analysis-loading-panel rounded-xl border p-5 sm:p-6"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start gap-4">
            <div className="analysis-loader-mark" aria-hidden="true">
              <Dna className="analysis-loader-icon size-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan">
                <span className="analysis-live-dot" />
                Sequence processor
              </div>
              <p className="text-base font-semibold">
                {fastaAnalyzing ? "Preparing FASTA analysis" : "Preparing the analysis report"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {fastaAnalyzing
                  ? "Validating records and processing composition, strand relationships, and reading frames."
                  : "Processing composition, strand relationships, and reading frames."}
              </p>
              <div className="analysis-progress-track mt-4 h-1.5 overflow-hidden rounded-full">
                <div className="analysis-progress-bar h-full rounded-full" />
              </div>
              <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>Sequence scan</span>
                <span className="analysis-base-signal" aria-hidden="true">
                  <span>A</span>
                  <span>T</span>
                  <span>G</span>
                  <span>C</span>
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {fastaRecords.length > 0 && (
        <section
          className="space-y-4 rounded-xl border bg-card p-4"
          aria-label="FASTA analysis results"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">FASTA analysis summary</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {fastaFile?.name} · {fastaRecords.length.toLocaleString()} sequences ·{" "}
                {fastaRecords
                  .reduce((total, record) => total + record.analysis.length, 0)
                  .toLocaleString()}{" "}
                total nucleotides
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadCombinedFastaPdf}
                disabled={!fastaExportModule}
                className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary disabled:cursor-wait disabled:opacity-60"
              >
                {fastaExportModule ? (
                  <Download className="size-4" />
                ) : (
                  <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
                )}
                Download combined PDF
              </button>
              <button
                type="button"
                onClick={downloadFastaCsv}
                disabled={!fastaExportModule}
                className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary disabled:cursor-wait disabled:opacity-60"
              >
                <Download className="size-4" />
                Export CSV
              </button>
            </div>
          </div>
          {fastaExportError && (
            <p role="alert" className="text-sm text-red-500">
              FASTA export failed: {fastaExportError}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {fastaRecords.map((record, index) => (
              <button
                type="button"
                key={`${record.id}:${index}`}
                onClick={() => selectFastaRecord(index)}
                aria-pressed={selectedFastaIndex === index}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  selectedFastaIndex === index
                    ? "border-cyan bg-cyan/5"
                    : "border-border/70 hover:bg-secondary/50"
                }`}
              >
                <span className="block font-mono text-[10px] uppercase tracking-wide text-cyan">
                  Record {index + 1}
                </span>
                <span className="mt-1 block break-all font-mono text-sm font-semibold">
                  {record.id}
                </span>
                {record.description && (
                  <span className="mt-1 block line-clamp-2 text-xs text-muted-foreground">
                    {record.description}
                  </span>
                )}
                <span className="mt-2 block text-xs text-muted-foreground">
                  {record.analysis.input_type} · {record.analysis.length.toLocaleString()} nt · GC{" "}
                  {record.analysis.gc_content.toFixed(2)}%
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {result && (
        <div
          key={`${result.input_type}:${result.sequence_id ?? ""}:${result.sequence}`}
          className="analysis-report space-y-6"
        >
          <section aria-labelledby="report-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="report-title" className="text-xl font-semibold">
                  Detailed {result.input_type} analysis
                  {result.sequence_id ? ` · ${result.sequence_id}` : ""}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Standard genetic code · {result.length.toLocaleString()} nucleotides analyzed
                  {result.sequence_description ? ` · ${result.sequence_description}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={downloadReport}
                  disabled={exportingPdf || !pdfExportModule}
                  className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary disabled:cursor-wait disabled:opacity-60"
                >
                  {exportingPdf ? (
                    <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
                  ) : (
                    <Download className="size-4" />
                  )}
                  {exportingPdf
                    ? "Building PDF..."
                    : pdfExportModule
                      ? "Download PDF"
                      : "Preparing PDF..."}
                </button>
                <span className="rounded-full border px-3 py-1 text-xs">{result.input_type}</span>
              </div>
            </div>
            {pdfError && (
              <p role="alert" className="mb-3 text-sm text-red-500">
                PDF export failed: {pdfError}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Sequence length" value={`${result.length.toLocaleString()} nt`} />
              <Stat label="GC content" value={`${result.gc_content.toFixed(2)}%`} />
              <Stat label="AT content" value={`${result.at_content.toFixed(2)}%`} />
              <Stat label="GC skew (G−C)/(G+C)" value={`${result.gc_skew.toFixed(2)}%`} />
            </div>
          </section>

          <section className="grid gap-4 xl:grid-cols-2" aria-label="Composition charts">
            <div className="rounded-xl border bg-card p-4">
              <SectionHeading
                title="Nucleotide composition"
                description="Proportion of each base in the submitted sequence."
              />
              <div className="grid items-center gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="h-64 min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={displayBases}
                        dataKey="count"
                        nameKey="name"
                        innerRadius="48%"
                        outerRadius="82%"
                        paddingAngle={2}
                        stroke="var(--card)"
                        animationBegin={120}
                        animationDuration={1400}
                        animationEasing="ease-out"
                      >
                        {displayBases.map((base) => (
                          <Cell key={base.base} fill={base.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        {...chartTooltipStyle}
                        formatter={(value, _name, item) => [
                          `${value} (${Number(item.payload.percentage).toFixed(2)}%)`,
                          item.payload.name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs text-muted-foreground">
                      <tr>
                        <th className="py-2">Base</th>
                        <th className="py-2">Count</th>
                        <th className="py-2">Percent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayBases.map((base) => (
                        <tr key={base.base} className="border-t border-border">
                          <td className="py-2">
                            <span
                              className="mr-2 inline-block size-2.5 rounded-full"
                              style={{ backgroundColor: base.color }}
                            />
                            {base.base} · {base.name}
                          </td>
                          <td className="py-2 font-mono">{base.count}</td>
                          <td className="py-2 font-mono">{base.percentage.toFixed(2)}%</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-border font-medium">
                        <td className="py-2">Total</td>
                        <td className="py-2 font-mono">{result.length}</td>
                        <td className="py-2 font-mono">100%</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4">
              <SectionHeading
                title="GC content by sequence window"
                description="Overlapping windows reveal local GC-rich and GC-poor regions."
              />
              <div className="h-64 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.gc_windows} margin={{ top: 8, right: 12, bottom: 4 }}>
                    <defs>
                      <linearGradient id="sequence-gc-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--cyan)" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="var(--cyan)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="start"
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                      label={{ value: "Window start (nt)", position: "insideBottom", offset: -2 }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    />
                    <Tooltip
                      {...chartTooltipStyle}
                      formatter={(value) => [`${value}%`, "GC content"]}
                      labelFormatter={(value) => `Window starts at nt ${value}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="gc_content"
                      stroke="var(--cyan)"
                      fill="url(#sequence-gc-fill)"
                      animationBegin={180}
                      animationDuration={1400}
                      animationEasing="ease-out"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-muted-foreground">
                Window size: {Math.min(50, result.length)} nt · {result.gc_windows.length} windows
              </p>
            </div>
          </section>

          <section className="rounded-xl border bg-card p-4">
            <SectionHeading
              title="Base-by-base strand pairing"
              description="Each row aligns the submitted strand with its Watson–Crick complement."
            />
            <div className="mb-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 text-xs text-muted-foreground sm:grid-cols-[10rem_minmax(0,1fr)]">
              <span>Position</span>
              <div className="grid grid-cols-2 gap-3">
                <span>5′ → 3′ · {result.input_type}</span>
                <span>3′ → 5′ · Complement</span>
              </div>
            </div>
            <p className="mb-2 text-xs text-muted-foreground">
              Showing bases 1–{Math.min(visibleBases, result.length)} of {result.length}
            </p>
            <div className="max-h-96 space-y-1 overflow-auto font-mono text-sm">
              {sequenceChunks.map((chunk) => (
                <div
                  key={chunk.start}
                  className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 border-t border-border/60 py-1.5 sm:grid-cols-[10rem_minmax(0,1fr)]"
                >
                  <span className="text-xs text-muted-foreground">
                    {chunk.start + 1}–{chunk.start + chunk.sequence.length}
                  </span>
                  <div className="grid min-w-0 grid-cols-2 gap-3">
                    <SequenceBases value={chunk.sequence} isRNA={isRNA ?? false} />
                    <SequenceBases value={chunk.complement} isRNA={isRNA ?? false} />
                  </div>
                </div>
              ))}
            </div>
            {result.length > visibleBases && (
              <button
                className="mt-3 text-sm text-primary hover:underline"
                onClick={() =>
                  setVisibleBases((current) =>
                    Math.min(result.length, current + INITIAL_SEQUENCE_BASES),
                  )
                }
              >
                Show next {Math.min(INITIAL_SEQUENCE_BASES, result.length - visibleBases)} bases
              </button>
            )}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <SequenceBlock
                title="Reverse complement · 5′ → 3′"
                value={result.reverse_complement.replace(/T/g, isRNA ? "U" : "T")}
              />
              <SequenceBlock
                title={isRNA ? "DNA equivalent" : "Transcribed RNA"}
                value={isRNA ? result.sequence : result.transcribed_rna}
              />
            </div>
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <div className="rounded-xl border bg-card p-4">
              <SectionHeading
                title="Dinucleotide frequencies"
                description="Counts of each adjacent two-base combination in the sequence."
              />
              <div className="h-72 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dinucleotideChartData} margin={{ top: 8, right: 8, bottom: 8 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="pair"
                      tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    />
                    <Tooltip {...chartTooltipStyle} />
                    <Bar
                      dataKey="count"
                      name="Count"
                      fill="var(--primary)"
                      radius={[3, 3, 0, 0]}
                      animationBegin={220}
                      animationDuration={1400}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="py-2">Pair</th>
                      <th className="py-2">Count</th>
                      <th className="py-2">Fraction of adjacent pairs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dinucleotides.map(([pair, count]) => (
                      <tr key={pair} className="border-t border-border/60">
                        <td className="py-1.5 font-mono">
                          {pair.replace(/T/g, isRNA ? "U" : "T")}
                        </td>
                        <td className="py-1.5 font-mono">{count}</td>
                        <td className="py-1.5 font-mono">
                          {result.length > 1
                            ? `${((count / (result.length - 1)) * 100).toFixed(2)}%`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border bg-card p-4">
                <SectionHeading
                  title="Sequence statistics"
                  description="Additional composition and motif counts."
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Stat
                    label="A + T bases"
                    value={`${result.counts.A + result.counts.T} (${result.at_content.toFixed(2)}%)`}
                  />
                  <Stat
                    label="G + C bases"
                    value={`${result.counts.G + result.counts.C} (${result.gc_content.toFixed(2)}%)`}
                  />
                  <Stat label="GC skew" value={`${result.gc_skew.toFixed(2)}%`} />
                  <Stat label="AT skew" value={`${result.at_skew.toFixed(2)}%`} />
                  <Stat label="CpG sites" value={String(result.dinucleotide_counts["CG"])} />
                  <Stat label="Ambiguous bases" value="0" />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Skew is calculated as (G−C)/(G+C) or (A−T)/(A+T), multiplied by 100. Only A/T/G/C
                  bases are accepted.
                </p>
              </div>

              <div className="rounded-xl border bg-card p-4">
                <SectionHeading
                  title="Codon usage"
                  description="All 64 codons counted in the forward reading frame (+1)."
                />
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {codonUsage.map(([codon, count]) => (
                    <div
                      key={codon}
                      className="rounded-md border border-border/70 px-2 py-1.5 text-center"
                      title={`${codon.replace(/T/g, isRNA ? "U" : "T")}: ${count} occurrence(s)`}
                    >
                      <div className="font-mono text-xs">
                        {codon.replace(/T/g, isRNA ? "U" : "T")}
                      </div>
                      <div className="text-xs text-muted-foreground">{count}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border bg-card p-4">
            <SectionHeading
              title="Six-frame translation"
              description="Standard genetic code. Frames are translated in the displayed DNA orientation and its reverse complement."
            />
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {Object.entries(result.reading_frames).map(([frame, readingFrame]) => {
                const expanded = expandedFrames.includes(frame);
                const visibleProtein = expanded
                  ? readingFrame.protein
                  : readingFrame.protein.slice(0, 300);
                return (
                  <div key={frame} className="rounded-lg border border-border/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold">Frame {frame}</h3>
                      <span className="text-xs text-muted-foreground">
                        {readingFrame.codon_count} codons
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {readingFrame.start_count} start codons · {readingFrame.stop_count} stop
                      codons
                    </p>
                    <p className="mt-3 max-h-32 overflow-auto break-all rounded bg-background p-2 font-mono text-xs">
                      {visibleProtein || "No complete codons"}
                      {!expanded && readingFrame.protein.length > 300 && "…"}
                    </p>
                    {readingFrame.protein.length > 300 && (
                      <button
                        className="mt-2 text-xs text-primary hover:underline"
                        onClick={() =>
                          setExpandedFrames((current) =>
                            expanded
                              ? current.filter((value) => value !== frame)
                              : [...current, frame],
                          )
                        }
                      >
                        {expanded ? "Show shorter preview" : "Show full translation"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border bg-card p-4">
            <SectionHeading
              title="Forward-frame codon translation"
              description="Every complete triplet in frame +1, with its one-letter and full amino-acid name."
            />
            <p className="mb-2 text-xs text-muted-foreground">
              Showing {translatedCodons.length} of {result.codons.length} complete codons
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Position</th>
                    <th className="py-2 pr-4">Codon</th>
                    <th className="py-2 pr-4">Amino acid</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2">Annotation</th>
                  </tr>
                </thead>
                <tbody>
                  {translatedCodons.map((codon) => (
                    <tr key={codon.position} className="border-t border-border/60">
                      <td className="py-2 pr-4 font-mono">
                        {codon.position}–{codon.position + 2}
                      </td>
                      <td className="py-2 pr-4 font-mono">
                        {codon.codon.replace(/T/g, isRNA ? "U" : "T")}
                      </td>
                      <td className="py-2 pr-4 font-mono">{codon.amino_acid}</td>
                      <td className="py-2 pr-4">{codon.amino_acid_name}</td>
                      <td className="py-2">
                        {codon.is_start ? "Start" : codon.is_stop ? "Stop" : "—"}
                      </td>
                    </tr>
                  ))}
                  {result.codons.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-4 text-muted-foreground">
                        This sequence has no complete three-base codons.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {result.codons.length > visibleCodons && (
              <button
                className="mt-3 text-sm text-primary hover:underline"
                onClick={() => setVisibleCodons((current) => current + INITIAL_CODONS)}
              >
                Show next {Math.min(INITIAL_CODONS, result.codons.length - visibleCodons)} codons
              </button>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              A trailing 1–2 bases that do not form a complete codon are not translated.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-4">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/40 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}

function SequenceBases({ value, isRNA }: { value: string; isRNA: boolean }) {
  return (
    <span className="break-all">
      {value.split("").map((base, index) => (
        <span key={index} className={baseColor(base)}>
          {base === "T" && isRNA ? "U" : base}
        </span>
      ))}
    </span>
  );
}

function baseColor(base: string) {
  switch (base) {
    case "A":
      return "text-nuc-a";
    case "T":
      return "text-nuc-t";
    case "G":
      return "text-nuc-g";
    case "C":
      return "text-nuc-c";
    default:
      return "";
  }
}

function SequenceBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-border/70 p-3">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="mt-2 max-h-32 overflow-auto break-all font-mono text-xs text-muted-foreground">
        {value}
      </p>
    </div>
  );
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}
