# CLAUDE.md

Vite + React 18 + MUI v5, plain JSX, no TypeScript, no test runner. Backend: `~/git/valuation-scanner` (read its CLAUDE.md).

- `npm run dev` (:5173, proxies `/api` → 127.0.0.1:8080). `./deploy.sh` builds and **wipes and replaces** `../valuation-scanner/src/main/resources/static/`; that is the deployment.
- **No router.** `App.jsx` holds `page` + `companyId`; a set `companyId` takes over the main area with `CompanyPage`. `refreshKey` remounts pages after an ingestion run. Don't add a router without asking.
- **HTTP only through `src/api.js`** (`api()` / `apiFetch()`): it adds the `X-Requested-With: valuation-scanner` CSRF header on non-GET (the backend rejects writes without it) and turns Spring errors into readable messages. `useApi(url)` keeps the previous data while refetching. Long tasks return job ids; poll with `waitForJob`.
- Metric units (`ratio`/`pct`/`pp`/`x`/`usd`) are formatted by `format.js#fmtValue`. Always render metrics through `MetricCell` so non-VALID statuses are labelled; never show missing as 0.
- Charts: `components/LineChart.jsx` (inline SVG; one y-axis; colors `VIZ.series` by fixed entity order; legend + direct labels for ≥2 series; crosshair tooltip). Status colors (`STATUS`) are never series colors.
- Copy must keep the disclaimers: synthetic data banner, "relative ranks, not recommendations", thresholds illustrative, fixture research "not AI".
- Verifying: changes only reach :8080 after `./deploy.sh` and a backend rebuild. Screenshot procedure (Playwright, nav-by-click) is in the backend CLAUDE.md under "Verifying UI changes".
