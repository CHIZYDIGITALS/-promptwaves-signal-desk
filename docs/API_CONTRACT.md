# SIGNAL DESK API contract

Shared integration contract for the backend, AI/multi-agent, and frontend work. The canonical field names and TypeScript shapes are in `shared/types/research.ts`.

## Status and conventions

**Implemented now:** `GET /api/health`, `GET /api/market/:symbol/quote`, and `GET /api/market/:symbol/history`.

**Planned for the finished MVP:** research runs, feed items, and paper portfolio routes below. These are target shapes, not routes available in the current backend yet. Update this document and the shared TypeScript types before changing a shape another teammate may depend on.

Base URL: `http://localhost:3000/api`. JSON uses camelCase; timestamps are ISO 8601 UTC. Probabilities, confidence, credibility, weights and drawdowns are decimals from `0` to `1`.

## Existing market routes

- `GET /health` returns `{ "status": "ok", "service": "signal-desk-api" }`.
- `GET /market/:symbol/quote?range=1d&interval=5m` returns `MarketQuote`. Pass a ticker such as `RELIANCE`; the backend adds `.NS` for the NSE provider.
- `GET /market/:symbol/history?range=1mo&interval=1d` returns `MarketHistory`. Supported ranges: `1d`, `5d`, `1mo`, `3mo`, `6mo`, `1y`; intervals: `1m`, `5m`, `15m`, `1d`, `1wk`.

Market data uses the Yahoo Finance chart API and includes a source URL.

## Research runs

### `POST /research/runs` — planned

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

### `GET /research/runs/:runId` — planned

Returns `ResearchReport`. Poll while status is `queued` or `running`; render findings at `completed`; show `error` at `failed`. Running reports may include `progress.stage` and `progress.percent` (0–100). A completed report contains the plain-language summary, claims, citations, Bull/Bear/Risk positions, debate rounds, Judge thesis, probabilistic forecast, manipulation assessment and disclaimer.

### `GET /research/runs?symbol=RELIANCE&limit=10` — planned

Returns `{ "items": ResearchReport[], "nextCursor": string | null }`.

Every factual `ResearchClaim` must cite one or more `EvidenceCitation.id` values. Agent arguments link claim and evidence IDs. Evidence marked `rejected` cannot support the Judge thesis or forecast.

## Live feed and reruns

- `GET /feed?symbol=RELIANCE&limit=50` — planned; returns `{ "items": FeedItem[] }`, newest first.
- `POST /feed/items` — planned; accepts `CreateFeedItemRequest`, returns a `FeedItem` with an ID and initial verification state.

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

- `GET /portfolio` — planned; returns `PaperPortfolio` with cash, marked positions, sector exposure, drawdown, limits and risk status.
- `POST /portfolio/trades` — planned; accepts `{ "symbol": "RELIANCE", "side": "buy", "quantity": 2 }`, returns `PaperTradeResult`. Backend deterministically calculates price, total, exposures and limit checks. Reject trades that break configured limits. No brokerage connection or real order is allowed.
- `POST /portfolio/stress-tests` — planned; accepts `{ "scenario": "market_drop", "shockPercent": -0.1 }`, returns `{ "portfolioValueBefore": number, "portfolioValueAfter": number, "loss": number, "lossPercent": number, "positionImpacts": [{ "symbol": string, "valueBefore": number, "valueAfter": number }] }`. Calculations are deterministic.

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
