# Valuation Scanner UI

Single-page frontend for `~/git/valuation-scanner` (Vite + React 18 + MUI v5).

```bash
npm install
npm run dev        # :5173, proxies /api to 127.0.0.1:8080 (backend must be running)
./deploy.sh        # build and copy into ../valuation-scanner/src/main/resources/static
```

Pages: Dashboard, Screener, Company detail, Anomalies (with research), Watchlists,
Scoring profiles, Backtests, Data health.
