# SIGNAL DESK

Autonomous multi-agent research desk for Indian retail investors.

## Backend quick start

```bash
cd server
npm install
npm run dev
```

The API listens on `http://localhost:3000` by default. Set `PORT` to change it.

### Endpoints

- `GET /api/health` — service health.
- `GET /api/market/:symbol/quote` — latest NSE quote, e.g. `/api/market/RELIANCE/quote`.
- `GET /api/market/:symbol/history?range=1mo&interval=1d` — close-price series.
- `GET /api/feed?symbol=RELIANCE` and `POST /api/feed/items` — in-memory live feed.
- `POST /api/research/runs`, `GET /api/research/runs/:runId`, and `GET /api/research/runs` — run lifecycle and polling.
- `GET /api/portfolio`, `POST /api/portfolio/trades`, and `POST /api/portfolio/stress-tests` — paper-only portfolio.

Market data comes from the Yahoo Finance chart API and is returned with its source URL. Availability and terms depend on the provider; this project currently uses its public chart endpoint without an API key.

Feed, research-run, and paper-portfolio state is currently held in memory and resets when the server restarts. Research runs are powered by the registered `GeminiResearchAnalyzer` (`RESEARCH_ANALYZER` provider, delegating to the pipeline in `server/src/ai-core/`); set `GEMINI_API_KEY` and/or `COHERE_API_KEY` in `server/.env` (see `server/.env.example`) or runs finish with an explicit failed status. Start with `gemini-3.8-flash` or `gemini-4-hydrogen` for your main test logic, and switch to `gemini-3.5-flash-lite` when running tight retry/test loops so you conserve quota. You can also inspect Usage and Logs in AI Studio as you test. See [docs/API_CONTRACT.md](docs/API_CONTRACT.md) and the AI result types in `shared/types/ai.ts`.

## Hackathon disclosures

- Data source: Yahoo Finance chart API for NSE-listed symbols (`.NS`).
- AI coding assistants: Codex (OpenAI).
- This project is for research and education, not investment advice. Forecasts are uncertain; no returns are promised. Paper trading only; no brokerage connections.
