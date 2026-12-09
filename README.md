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

Market data comes from the Yahoo Finance chart API and is returned with its source URL. Availability and terms depend on the provider; this project currently uses its public chart endpoint without an API key.

## Hackathon disclosures

- Data source: Yahoo Finance chart API for NSE-listed symbols (`.NS`).
- AI coding assistants: Codex (OpenAI).
- This project is for research and education, not investment advice. Forecasts are uncertain; no returns are promised. Paper trading only; no brokerage connections.
