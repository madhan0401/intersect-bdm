# AI-USAGE.md

Honest record of AI tools used to build **Intersect – BDM Field Visit Management System**.

## AI Tools Used
- **Google Antigravity** (agentic coding assistant powered by Gemini) for CSV inspection scripts, React/Vite/Tailwind architecture, PapaParse data-layer implementation, UI components, build verification, and documentation.
- **Python 3.14 & Node.js 24** for verifying exact CSV schemas, relationships, billing status distributions, checklist limits, and storage deduplication logic.

## What AI Helped With
1. **CSV Data Inspection:** Wrote `inspect_intersect.py` to examine column names, missing values, town aliases (`Mdu`, `Madras`, `Cbe`, `Tanjore`, `Nellai`, `Tiruchirappalli`, `Tiruppur`), duplicate codes, and billing month coverage across all four CSVs.
2. **Data Processing Layer:** Generated `src/data/dataProcessor.js` using PapaParse with town normalization, flexible date parsing, billing classification (`active`, `declining`, `missed_latest`, `dormant`, `no_billing`), and nearby shared-wall detection (≤ 250m).
3. **UI Screens & Workflow:** Built all 7 screens (`DashboardPage`, `OutletListPage`, `OutletDetailsPage`, `StartVisitPage`, `ChecklistPage`, `VisitOutcomePage`, `VisitHistoryPage`) with clean white/navy/blue SaaS styling, desktop sidebar + mobile bottom navigation, Recharts 6-month billing bar charts, Browser Geolocation capture, and `localStorage` draft + completed-visit persistence.
4. **Documentation:** Drafted `README.md` and `vercel.json` deployment config.

## Actual Mistake Caught & How It Was Fixed

### Small CSV Inlining (`bdms.csv`) in Vite Production Build
- **What happened:** On the first `npm run build`, I imported all 4 CSVs using Vite `?url` imports without overriding Vite's default `assetsInlineLimit` (4 KB). While `outlets.csv` (89 KB), `billing-monthly.csv` (54 KB), and `visit-log.csv` (532 KB) were emitted to `dist/assets/`, **`bdms.csv` (608 bytes) was silently missing from `dist/assets/`** because Vite converted it into an inline `data:text/csv;base64,...` URI. Under strict CSP rules (such as hardened Vercel headers), XHR/fetch requests against `data:` URLs can fail.
- **How it was caught:** Inspected the actual `vite build` output listing and noticed only 3 `.csv` files appeared instead of 4.
- **How it was fixed:** Added `build: { assetsInlineLimit: 0 }` to `vite.config.js` and re-ran `npm run build`, confirming `dist/assets/bdms-B2nwgqwh.csv` is now emitted as a real static asset alongside the other three CSVs.

### Secondary Catch During Code Review
- In `src/pages/OutletListPage.jsx`, `bdmFilter` initially read `selectedBdmCode` only on first mount (`useState(selectedBdmCode)`). Changing the BDM selector in the sidebar while already viewing the Outlets page wouldn't update the table filter. Fixed by adding a `useEffect` syncing `bdmFilter` and resetting pagination to page 1 whenever `selectedBdmCode` changes.
