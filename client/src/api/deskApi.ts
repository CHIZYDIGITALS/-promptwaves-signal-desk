import type {
  CreateFeedItemRequest,
  CreatePaperTradeRequest,
  CreateResearchRunRequest,
  CreateResearchRunResponse,
  FeedItem,
  MarketHistory,
  MarketQuote,
  PaperPortfolio,
  PaperTradeResult,
  ResearchRunResponse,
  StressTestRequest,
  StressTestResult,
} from "../../../shared/types/research";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:3000/api";

export interface HealthResponse {
  status: "ok";
  service: string;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => response.statusText);
    let message = text || `Request failed with status ${response.status}`;
    try {
      const body = JSON.parse(text) as { message?: string | string[] };
      if (body.message) message = Array.isArray(body.message) ? body.message.join("; ") : body.message;
    } catch {
      // Keep the provider's plain-text error message.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const deskApi = {
  getHealth: () => requestJson<HealthResponse>("/health"),
  getQuote: (symbol: string) =>
    requestJson<MarketQuote>(`/market/${encodeURIComponent(symbol)}/quote`),
  getHistory: (symbol: string, range = "1mo", interval = "1d") =>
    requestJson<MarketHistory>(
      `/market/${encodeURIComponent(symbol)}/history?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`
    ),
  getFeed: (ticker: string) =>
    requestJson<{ items: FeedItem[] }>(`/feed?symbol=${encodeURIComponent(ticker)}`).then((result) => result.items),
  createFeedItem: (payload: CreateFeedItemRequest) =>
    requestJson<FeedItem>("/feed/items", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  startResearch: (payload: CreateResearchRunRequest) =>
    requestJson<CreateResearchRunResponse>("/research/runs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getResearchRun: (runId: string) =>
    requestJson<ResearchRunResponse>(`/research/runs/${encodeURIComponent(runId)}`),
  getPortfolio: () => requestJson<PaperPortfolio>("/portfolio"),
  createPaperTrade: (payload: CreatePaperTradeRequest) =>
    requestJson<PaperTradeResult>("/portfolio/trades", { method: "POST", body: JSON.stringify(payload) }),
  stressTest: (payload: StressTestRequest) =>
    requestJson<StressTestResult>("/portfolio/stress-tests", { method: "POST", body: JSON.stringify(payload) }),
};
