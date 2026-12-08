import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Eye, LoaderCircle, Search } from "lucide-react";
import { PageHeader } from "@/components/app/AppShell";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  fetchAnalysisHistory,
  fetchAnalysisHistoryDetail,
  type AnalysisHistoryDetail,
  type AnalysisHistoryRecord,
  type AnalysisStatus,
} from "@/lib/analysis-history";
import type { AnalysisResult } from "@/lib/analysis-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Analysis History — BioSeq-Mini" },
      { name: "description", content: "Browse, search and sort past DNA sequence analyses." },
      { property: "og:title", content: "Analysis History — BioSeq-Mini" },
      { property: "og:description", content: "A searchable record of your sequence analyses." },
    ],
  }),
  component: HistoryPage,
});

const STATUS = ["All", "Completed", "Processing", "Failed"] as const;
type SortKey = "id" | "name" | "length" | "gc_content" | "date" | "status";
const statusCls: Record<AnalysisStatus, string> = {
  Completed: "text-success bg-success/10 border-success/30",
  Processing: "text-cyan bg-cyan/10 border-cyan/30",
  Failed: "text-destructive bg-destructive/10 border-destructive/30",
};

function HistoryPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<(typeof STATUS)[number]>("All");
  const [sort, setSort] = useState<{ k: SortKey; asc: boolean }>({ k: "date", asc: false });
  const [records, setRecords] = useState<AnalysisHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<AnalysisHistoryRecord | null>(null);
  const [detail, setDetail] = useState<AnalysisHistoryDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const selectedId = selected?.id;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    fetchAnalysisHistory(controller.signal)
      .then(setRecords)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error ? error.message : "The analysis history failed to load.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    fetchAnalysisHistoryDetail(selectedId, controller.signal)
      .then(setDetail)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setDetailError(
            error instanceof Error ? error.message : "The analysis details failed to load.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });
    return () => controller.abort();
  }, [selectedId]);

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return records
      .filter(
        (record) =>
          (status === "All" || record.status === status) &&
          (!query ||
            record.name.toLowerCase().includes(query) ||
            record.id.toLowerCase().includes(query)),
      )
      .sort((left, right) => {
        const a = left[sort.k] ?? "";
        const b = right[sort.k] ?? "";
        const comparison =
          typeof a === "number" && typeof b === "number"
            ? a - b
            : String(a).localeCompare(String(b), undefined, { numeric: true });
        return comparison * (sort.asc ? 1 : -1);
      });
  }, [q, records, sort, status]);

  const H = ({ k, label, right }: { k: SortKey; label: string; right?: boolean }) => (
    <th className={cn("px-5 py-3 font-medium", right && "text-right")}>
      <button
        onClick={() => setSort({ k, asc: sort.k === k ? !sort.asc : true })}
        className={cn(
          "inline-flex items-center gap-1 hover:text-foreground",
          sort.k === k && "text-foreground",
        )}
      >
        {label}
        <ArrowUpDown className="size-3" />
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Module 04 · Records"
        title="Analysis History"
        description="Every sequence you've analyzed, in one place."
      />
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <div className="flex h-9 flex-1 items-center gap-2 rounded-md border border-border bg-background/50 px-3 sm:max-w-xs">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name or ID"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex rounded-md border border-border p-0.5">
            {STATUS.map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={cn(
                  "rounded px-3 py-1 text-xs transition-colors",
                  status === s
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s}
              </button>
            ))}
          </div>
          <span className="ml-auto font-mono text-xs text-muted-foreground">
            {loading ? "Loading…" : `${rows.length} results`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <H k="id" label="Analysis ID" />
                <H k="name" label="Sequence Name" />
                <H k="length" label="Length" right />
                <H k="gc_content" label="GC Content" right />
                <H k="date" label="Date" />
                <H k="status" label="Status" />
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-secondary/30">
                  <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">{r.id}</td>
                  <td className="px-5 py-3.5 font-medium">{r.name}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs">
                    {r.length === null ? "—" : `${r.length.toLocaleString()} bp`}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {r.gc_content === null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <div className="inline-flex items-center gap-2">
                        <div className="h-1 w-12 overflow-hidden rounded-full bg-secondary">
                          <div className="h-full bg-cyan" style={{ width: `${r.gc_content}%` }} />
                        </div>
                        <span className="font-mono text-xs">{r.gc_content.toFixed(2)}%</span>
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">
                    {r.date.slice(0, 10)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={cn("rounded-full border px-2 py-0.5 text-xs", statusCls[r.status])}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => setSelected(r)}
                      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary"
                    >
                      <Eye className="size-3.5" /> View Details
                    </button>
                  </td>
                </tr>
              ))}
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted-foreground">
                    <LoaderCircle className="mr-2 inline size-4 animate-spin" />
                    Loading analysis history…
                  </td>
                </tr>
              )}
              {!loading && loadError && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <p role="alert" className="mb-3 text-sm text-destructive">
                      {loadError}
                    </p>
                    <button
                      onClick={() => setRefreshKey((key) => key + 1)}
                      className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-secondary"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              )}
              {!loading && !loadError && !rows.length && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted-foreground">
                    {records.length
                      ? "No analyses match your filters."
                      : "No analyses yet. Analyze a sequence to see it here."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detail?.name ?? selected?.name ?? "Analysis details"}</DialogTitle>
            <DialogDescription>
              {detail?.id ?? selected?.id} · {detail?.status ?? selected?.status}
            </DialogDescription>
          </DialogHeader>
          {detailLoading && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              <LoaderCircle className="mr-2 inline size-4 animate-spin" />
              Loading analysis results…
            </p>
          )}
          {detailError && (
            <p role="alert" className="text-sm text-destructive">
              {detailError}
            </p>
          )}
          {detail &&
            !detailLoading &&
            (detail.analysis ? (
              <AnalysisDetails analysis={detail.analysis} />
            ) : (
              <p className="rounded-md border border-border bg-secondary/30 p-4 text-sm">
                {detail.error ??
                  (detail.status === "Processing"
                    ? "This analysis is still processing."
                    : "No computed result is available for this analysis.")}
              </p>
            ))}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AnalysisDetails({ analysis }: { analysis: AnalysisResult }) {
  const frames = Object.entries(analysis.reading_frames);

  return (
    <div className="space-y-4 overflow-hidden text-sm">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Type" value={analysis.input_type} />
        <Metric label="Length" value={`${analysis.length.toLocaleString()} nt`} />
        <Metric label="GC content" value={`${analysis.gc_content.toFixed(2)}%`} />
        <Metric label="AT content" value={`${analysis.at_content.toFixed(2)}%`} />
      </div>
      <div className="rounded-md border border-border p-3">
        <div className="mb-1 text-xs text-muted-foreground">Input sequence</div>
        <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-all font-mono text-xs">
          {analysis.input_sequence}
        </pre>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <SequenceValue label="Complement" value={analysis.complement} />
        <SequenceValue label="Reverse complement" value={analysis.reverse_complement} />
      </div>
      <div>
        <div className="mb-2 text-xs font-medium text-muted-foreground">Nucleotide counts</div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(analysis.counts).map(([base, count]) => (
            <span key={base} className="rounded-md border border-border px-3 py-1.5 font-mono">
              {base}: {count}
            </span>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-2 text-xs font-medium text-muted-foreground">Reading frames</div>
        <div className="grid gap-2 sm:grid-cols-2">
          {frames.map(([frame, result]) => (
            <div key={frame} className="rounded-md border border-border p-3">
              <div className="mb-1 font-mono text-xs text-cyan">
                {frame} · {result.codon_count} codons
              </div>
              <p className="break-all font-mono text-xs">
                {result.protein || "No complete codons"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-mono font-medium">{value}</div>
    </div>
  );
}

function SequenceValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border p-3">
      <div className="mb-1 text-xs text-muted-foreground">{label}</div>
      <pre className="max-h-24 overflow-auto whitespace-pre-wrap break-all font-mono text-xs">
        {value}
      </pre>
    </div>
  );
}
