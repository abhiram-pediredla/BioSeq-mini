import type { AnalysisResult } from "@/lib/analysis-types";

const API_BASE_URL = "http://127.0.0.1:8000";

export type AnalysisStatus = "Completed" | "Processing" | "Failed";

export type AnalysisHistoryRecord = {
  id: string;
  name: string;
  length: number | null;
  gc_content: number | null;
  date: string;
  status: AnalysisStatus;
  error: string | null;
};

export type AnalysisHistoryDetail = AnalysisHistoryRecord & {
  analysis: AnalysisResult | null;
};

async function responseError(response: Response, fallback: string): Promise<Error> {
  const body: unknown = await response.json().catch(() => null);
  const detail =
    typeof body === "object" && body !== null && "detail" in body ? body.detail : undefined;
  return new Error(typeof detail === "string" ? detail : fallback);
}

export async function fetchAnalysisHistory(signal?: AbortSignal): Promise<AnalysisHistoryRecord[]> {
  const response = await fetch(`${API_BASE_URL}/history`, { signal: signal ?? null });
  if (!response.ok) {
    throw await responseError(response, "The analysis history could not be loaded.");
  }
  const records: unknown = await response.json();
  if (!Array.isArray(records)) {
    throw new Error("The analysis history service returned an invalid response.");
  }
  return records as AnalysisHistoryRecord[];
}

export async function fetchAnalysisHistoryDetail(
  analysisId: string,
  signal?: AbortSignal,
): Promise<AnalysisHistoryDetail> {
  const response = await fetch(`${API_BASE_URL}/history/${encodeURIComponent(analysisId)}`, {
    signal: signal ?? null,
  });
  if (!response.ok) {
    throw await responseError(response, "The analysis details could not be loaded.");
  }
  return (await response.json()) as AnalysisHistoryDetail;
}
