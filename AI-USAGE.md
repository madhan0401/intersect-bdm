# AI-USAGE.md

Honest record of AI tools used to build **Intersect — BDM Field Visit Management System**.

## AI Tools Used
- **Google Antigravity** (agentic coding assistant powered by Gemini) for CSV inspection scripts, React/Vite/Tailwind architecture, PapaParse data processing, top-bar menu UI redesign, `BeatPlanPage` route map, `HomePage` / `ReportsPage` views, build verification, and documentation.
- **Node.js 24 & Python 3.14** scripts to verify exact CSV schemas, row counts, town alias normalization, billing status distributions, demo row checks, and build asset emission.

## What AI Helped With
1. **CSV Data Inspection:** Examined column names, missing values, town aliases (`Mdu`, `Madras`, `Cbe`, `Tanjore`, `Nellai`, `Tiruchirappalli`, `Tiruppur`), duplicate codes, status mismatches (e.g. `OA0758 Prime Mobile` marked `Dormant` while billing ₹99.89L), and billing month coverage across all four CSVs.
2. **Data Processing Layer:** Built `src/data/dataProcessor.js` using PapaParse with town normalization, flexible date parsing (`DD/MM/YYYY`, `YYYY-MM-DD`, `DD-MMM-YY`), billing classification (`active`, `declining`, `missed_latest`, `dormant`, `no_billing`), and nearby shared-wall detection (≤ 250m).
3. **Core Visit Flow & Screens:** Built the complete client-side app (`AppLayout`, `BeatPlanPage`, `HomePage`, `OutletListPage`, `OutletDetailsPage`, `StartVisitPage`, `ChecklistPage`, `VisitOutcomePage`, `VisitHistoryPage`, `ReportsPage`) with Recharts visualizations, Browser Geolocation capture, CSV export of app-saved visits, and `localStorage` draft + completed-visit persistence with duplicate prevention.
4. **UI Redesign into Separate Menus:** Refactored the single-page layout into a clean top-gradient pill menu bar (**Home**, **Beat Plan**, **Outlets**, **Visits**, **Reports**), white date/status sub-toolbar, left outlet queue, interactive SVG route map, and cohesive rounded-card design system.
5. **Documentation & Deployment Config:** Updated `README.md`, `AI-USAGE.md`, and `vercel.json`.

## Specific Mistakes AI Made & How They Were Caught

### 1. Small CSV Inlining (`bdms.csv`) in Vite Production Build
- **What AI got wrong:** On the first `npm run build`, all 4 CSVs were imported via Vite `?url` imports without overriding Vite's default `assetsInlineLimit` (4 KB). While `outlets.csv` (89 KB), `billing-monthly.csv` (54 KB), and `visit-log.csv` (532 KB) were emitted to `dist/assets/`, **`bdms.csv` (608 bytes) was silently missing** because Vite converted it into an inline `data:text/csv;base64,...` URI. Under hardened CSP rules on hosts like Vercel, `fetch`/XHR requests against `data:` URLs can fail.
- **How it was caught:** Inspected the actual `vite build` output asset listing and noticed only 3 `.csv` files appeared instead of 4.
- **How it was fixed:** Added `build: { assetsInlineLimit: 0 }` in `vite.config.js` and re-ran `npm run build`, verifying `dist/assets/bdms-B2nwgqwh.csv` is emitted as a standalone static asset alongside the other three CSVs.

### 2. Missing `lats` Variable During `BeatPlanPage` Map Refactor
- **What AI got wrong:** While refactoring `computeMapPositions()` in `src/pages/BeatPlanPage.jsx` to sort route pins west-to-east and align teardrop pin tips directly on the SVG route line, an edit accidentally removed `const lats = outlets.map((o) => o.lat);` while still calling `Math.min(...lats)` and `Math.max(...lats)` — which would have thrown a `ReferenceError` at runtime when rendering the map.
- **How it was caught:** Immediately reviewed the diff output from the edit call before finalizing and noticed `lats` was undeclared.
- **How it was fixed:** Restored `const lats = outlets.map((o) => o.lat);` and re-ran `npm run build` (exit code `0`).

### 3. Stale BDM Filter State in `OutletListPage.jsx`
- **What AI got wrong:** `bdmFilter` initially read `selectedBdmCode` only on first mount (`useState(selectedBdmCode)`), so changing the BDM selector while already viewing the Outlets page wouldn't update the displayed list.
- **How it was caught:** Caught during code review of the BDM selector interaction across pages.
- **How it was fixed:** Added a `useEffect` syncing `bdmFilter` and resetting pagination to page 1 whenever `selectedBdmCode` changes.

### 4. Browser Automation Check Unavailable
- Automated visual inspection via Chrome DevTools could not run on this machine because Chrome remote debugging (`DevToolsActivePort`) was not enabled. Verification relied on `npm run build`, live Vite dev server startup (`http://localhost:5173`), and direct manual inspection in the browser.
