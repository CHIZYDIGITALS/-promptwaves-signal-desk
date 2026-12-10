# SIGNAL DESK

Autonomous multi-agent research desk for Indian retail investors. Combines live NSE market data, an LLM-powered research pipeline, an in-memory live feed, and a paper-only portfolio with stress testing.

## Description

SIGNAL DESK is a full-stack research application. The backend (NestJS) exposes market data, a live feed, research runs, and a paper portfolio. Research runs are executed by the `GeminiResearchAnalyzer` (`RESEARCH_ANALYZER` provider), which delegates to the multi-stage pipeline in `server/src/ai-core/`. The frontend (React + Vite) renders the desk UI. Shared TypeScript types live in `shared/types/`.

## Tech stack

- **Backend**: NestJS 11, TypeScript, tsx (dev), tsc (build), Vitest, ESLint
- **Frontend**: React 19, Vite 8, Tailwind CSS 4, Recharts, lucide-react
- **AI**: `@google/genai` (Gemini), Cohere (optional)
- **Data**: Yahoo Finance chart API (public, no key)
- **Validation**: Zod
- **CI**: GitHub Actions (`.github/workflows/ci.yml`)

## Architecture

```
.
├── client/          # React + Vite frontend
│   └── src/
├── server/          # NestJS backend
│   └── src/
│       ├── ai-core/       # LLM providers, guardrails, pipeline, schemas
│       ├── market/        # Market data service/controllers
│       ├── feed/          # In-memory live feed
│       ├── research/      # Research run lifecycle
│       └── portfolio/    # Paper portfolio & stress tests
├── shared/types/    # Shared AI & research types
├── docs/            # API contract
└── .github/         # CI workflows
```

State (feed, research runs, paper portfolio) is held in memory and resets on server restart.

## How to run

### Backend

```bash
cd server
npm install
cp .env.example .env   # then add GEMINI_API_KEY
npm run dev
```

API listens on `http://localhost:3000` (override with `PORT`).

### Frontend

```bash
cd client
npm install
npm run dev
```

### Deployment

The backend is configured for Render with the root-level `render.yaml` Blueprint. In Render, create a Blueprint from this repository and select `feature/backend-setup` (or the final deployment branch). Render builds and starts the API from `server/`, with `/api/health` as its health check. The Blueprint requests `GEMINI_API_KEY` privately during initial service creation; for an existing Render service, add it in the service's Environment settings. Never commit the key.

The frontend is configured for Vercel as a static site. After the Render service is deployed, copy its public URL and set `VITE_API_URL` in the Vercel project environment to the full API base, for example `https://your-render-service.onrender.com/api`. Redeploy the frontend after setting it. `vercel.json` intentionally serves only the frontend; API calls go to Render.

### Environment

See `server/.env.example`. At least one LLM key (`GEMINI_API_KEY` and/or `COHERE_API_KEY`) is required, otherwise research runs fail with "No LLM provider configured". For local development, `npm run dev` loads `server/.env` when present. On Render, set the provider key in the service's environment settings.

## Commands

### Server (`server/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start dev server with watch |
| `npm run build` | Compile TypeScript |
| `npm run start` | Run compiled server |
| `npm run test` | Run tests once (Vitest) |
| `npm run test:watch` | Watch mode |
| `npm run lint` | Lint |
| `npm run lint:fix` | Lint and fix |

### Client (`client/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check and build |
| `npm run lint` | Lint |
| `npm run preview` | Preview production build |

## Endpoints

- `GET /api/health` — service health.
- `GET /api/market/:symbol/quote` — latest NSE quote, e.g. `/api/market/RELIANCE/quote`.
- `GET /api/market/:symbol/history?range=1mo&interval=1d` — close-price series.
- `GET /api/feed?symbol=RELIANCE` and `POST /api/feed/items` — in-memory live feed.
- `POST /api/research/runs`, `GET /api/research/runs/:runId`, `GET /api/research/runs` — run lifecycle and polling.
- `GET /api/portfolio`, `POST /api/portfolio/trades`, `POST /api/portfolio/stress-tests` — paper-only portfolio.

Market data comes from the Yahoo Finance chart API and is returned with its source URL. Availability and terms depend on the provider.

See [docs/API_CONTRACT.md](docs/API_CONTRACT.md) and shared types in `shared/types/ai.ts`.

## Tests

Server tests run with Vitest:

```bash
cd server
npm run test
```

Test files: `server/src/schemas.test.ts`, `server/src/ai-core/llm.utils.test.ts`, `server/src/research/citations.test.ts`, `server/src/research/limitEvidence.test.ts`, `server/src/research/research.service.integration.test.ts`, `server/src/market/market.service.test.ts`, `server/src/portfolio/portfolio.service.test.ts`.

## Hackathon disclosures

- Data source: Yahoo Finance chart API for NSE-listed symbols (`.NS`).
- AI coding assistants: Codex (OpenAI).
- This project is for research and education, not investment advice. Forecasts are uncertain; no returns are promised. Paper trading only; no brokerage connections.
