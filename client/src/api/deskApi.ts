import type {
  AiHealthResponse,
  DeskFeedItem,
  ResearchDeskReport,
} from "../../../shared/types/research";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:3000";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => response.statusText);
    throw new Error(text || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const deskApi = {
  getAiHealth: () => requestJson<AiHealthResponse>("/ai/health"),
  getFeed: (ticker: string) =>
    requestJson<DeskFeedItem[]>(`/feed/${encodeURIComponent(ticker)}`),
  upsertFeedItem: (payload: Omit<DeskFeedItem, "id"> & { id?: string }) =>
    requestJson<DeskFeedItem>("/feed", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteFeedItem: (ticker: string, id: string) =>
    requestJson<void>(
      `/feed/${encodeURIComponent(ticker)}/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    ),
  runAnalysis: (ticker: string) =>
    requestJson<ResearchDeskReport>(`/analyze/${encodeURIComponent(ticker)}`, {
      method: "POST",
    }),
  getLatestAnalysis: (ticker: string) =>
    requestJson<ResearchDeskReport>(
      `/analyze/${encodeURIComponent(ticker)}/latest`
    ),
};
