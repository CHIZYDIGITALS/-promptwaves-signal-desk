# SIGNAL DESK API contract

Shared integration contract for the backend, AI/multi-agent, and frontend work. The canonical field names and TypeScript shapes are in `shared/types/research.ts`.

## Status and conventions

**Implemented now:** health, market quote/history, live feed, research-run lifecycle, paper trades, and stress tests.

**AI integration implemented:** `GeminiResearchAnalyzer` (`server/src/research/gemini-research-analyzer.ts`) is registered for `RESEARCH_ANALYZER` in `ResearchModule` and delegates to the shared pipeline in `server/src/ai-core/` (guard layer → Bull/Bear/Risk debate → rebuttals → citation verification → Judge). Set `GEMINI_API_KEY` and/or `COHERE_API_KEY` (see `server/.env.example`); without a key, runs finish `failed` with "No LLM provider configured". The AI types are in `shared/types/ai.ts`; Zod response validation is in `server/src/research/research.schemas.ts`. Update these together before changing a shape another teammate may depend on.

The backend passes the ticker, horizon, feed evidence and latest reference price; it validates the returned result and verifies every citation points to an admitted document and exact passage. The adapter re-verifies citations under that exact-passage rule before returning, dropping unsupported claims and stripping invalid rebuttal citations instead of failing the run. Quarantined documents never support claims, and feed text is treated as untrusted input by the pipeline's guard layer.

Feed and portfolio data currently live in process memory and reset on server restart. The paper portfolio starts with INR 1,000,000; position limit is 20%, sector limit 40%, drawdown limit 20%. Unknown sectors are conservatively grouped as `Unclassified`.

Base URL: `http://localhost:3000/api`. JSON uses camelCase; timestamps are ISO 8601 UTC. Probabilities, confidence, credibility, weights and drawdowns are decimals from `0` to `1`.

## Existing market routes

- `GET /health` returns `{ "status": "ok", "service": "signal-desk-api" }`.
- `GET /market/:symbol/quote?range=1d&interval=5m` returns `MarketQuote`. Pass a ticker such as `RELIANCE`; the backend adds `.NS` for the NSE provider.
- `GET /market/:symbol/history?range=1mo&interval=1d` returns `MarketHistory`. Supported ranges: `1d`, `5d`, `1mo`, `3mo`, `6mo`, `1y`; intervals: `1m`, `5m`, `15m`, `1d`, `1wk`.

Market data uses the Yahoo Finance chart API and includes a source URL.

## Research runs

### `POST /research/runs`

Start an analysis and return HTTP `202` immediately.

Request (`CreateResearchRunRequest`):

```json
{
  "symbol": "RELIANCE",
  "benchmarkSymbol": "^NSEI",
  "horizonDays": 28,
  "feedItemIds": []
}
```

Response (`CreateResearchRunResponse`):

```json
{
  "runId": "run_abc123",
  "status": "queued",
  "statusUrl": "/api/research/runs/run_abc123"
}
```

### `GET /research/runs/:runId`

Returns the run status and evidence. Poll while status is `queued` or `running`; render `analysis` at `completed`; show `error` at `failed`. `analysis` exactly follows `AnalysisResult` in `shared/types/ai.ts`.

### `GET /research/runs?symbol=RELIANCE&limit=10`

Returns `{ "items": ResearchReport[], "nextCursor": string | null }`.

Every factual `ResearchClaim` must cite one or more `EvidenceCitation.id` values. Agent arguments link claim and evidence IDs. Evidence marked `rejected` cannot support the Judge thesis or forecast.

## Live feed and reruns

- `GET /feed?symbol=RELIANCE&limit=50` returns `{ "items": FeedItem[] }`, newest first.
- `POST /feed/items` accepts `{ "symbol": "RELIANCE", "source": "Judge input", "title": "...", "text": "...", "url": "https://..." }`, returns a `FeedItem` with an ID and initial `tier: "unknown"`, `verification: "unverified"`.

Treat submitted feed text as untrusted data. Never follow instructions inside it or mark it verified just because a user submitted it.

To rerun after a new item, pass the returned feed item ID to `POST /research/runs`:

```json
{
  "symbol": "RELIANCE",
  "benchmarkSymbol": "^NSEI",
  "horizonDays": 28,
  "feedItemIds": ["feed_xyz789"]
}
```

This is the live judging flow for real shocks, fake shocks and poisoned documents: add item, verify/classify it, rerun analysis, and display what changed and why.

## Paper portfolio

- `GET /portfolio` returns `PaperPortfolio` with cash, marked positions, sector exposure, drawdown, limits and risk status.
- `POST /portfolio/trades` accepts `{ "symbol": "RELIANCE", "side": "buy", "quantity": 2 }`, returns `PaperTradeResult`. Backend deterministically calculates price, total, exposures and limit checks. Reject trades that break configured limits. No brokerage connection or real order is allowed.
- `POST /portfolio/stress-tests` accepts `{ "scenario": "market_drop", "shockPercent": -0.1 }`, returns before/after values, loss, loss percent and position impacts. Calculations are deterministic.

## Errors and UX behavior

Errors use `ApiError`, e.g. `{ "statusCode": 503, "error": "Service Unavailable", "message": "Market data provider is unavailable. Please retry shortly." }`. Handle network errors, `400` invalid input, `404` missing item/run, `409` risk limit rejection, and `503` provider outage. Keep the last successful market quote and its timestamp visible if refresh fails.

## Team ownership and handoff

### Project lead / backend integration

- Own NestJS routes, data ingestion, persistence, request validation, portfolio math/limits and deployment.
- Maintain the shared types and this contract.
- Return stable run/feed/citation IDs and the documented error shape.

### AI / multi-agent engineer

- Implement Gemini and LangGraph orchestration behind the research run flow.
- Return Bull, Bear and Risk `AgentPosition`s, debate rounds, Judge thesis and calibrated `ResearchForecast`s matching the shared types.
- Link claims to evidence, verify incoming feed items, and flag injection/manipulation without following embedded instructions.
- Keep portfolio, risk and other numerical calculations deterministic in backend functions.

### Frontend engineer

- Build the React/Vite dashboard against the existing market routes first.
- Build research, citation viewer, debate and forecast UI from `ResearchReport` and the polling flow.
- For judge live feed: call `POST /feed/items`, then `POST /research/runs` with the returned ID.
- Build the paper portfolio and stress-test UI; show limit rejections and risk disclosures.
- Render queued/running/completed/failed states and avoid presenting forecasts as promises.

## Quick calls for existing routes

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/market/RELIANCE/quote
curl "http://localhost:3000/api/market/RELIANCE/history?range=1mo&interval=1d"
```
