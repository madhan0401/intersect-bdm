# Intersect — BDM Field Visit Management System

**Live Demo:** https://intersect-bdm-app.vercel.app/  
**GitHub Repo:** https://github.com/madhan0401/intersect-bdm

A practical, client-side React + Vite web application built for Business Development Managers (BDMs) visiting Apple iPhone retail outlets across Tamil Nadu.

## Problem Statement
Around 820 outlet records exist across 12 Tamil Nadu territories, yet fewer than 300 bill in a given month (457 active in Feb 2026 → 279 active in Jul 2026). Existing visit logs lack structured conversation capture, contain missing fields and cross-territory entries, and rely on GPS assumptions that break when multiple shops share the same building. This app helps BDMs prioritize follow-ups, review 6-month billing history before walking in, capture structured visits (≤ 5 questions), and persist reliable visit records.

## Navigation & Core User Journey
The interface uses a clean top-bar menu layout (with mobile bottom navigation) so each task lives on its own focused view instead of crowding everything onto one page:

- **Beat Plan (Default):** Left sidebar outlet queue with progress bar and `All / Done / Pending` tabs, interactive route map with clickable pins and floating **GPS Check-In** CTA, 4 KPI cards (visited count, billing/order total, Haversine route span, historical avg visit duration), **Current Outlet** & **Billing/Visit Snapshot** cards, **Route Timeline**, and **Day Summary**.
- **Home:** Executive overview with quick-launch menu cards, 6-month billing trend chart, and top 5 priority follow-ups.
- **Outlets:** Searchable, filterable, sortable directory of all 820 real records from `outlets.csv`. Clicking any outlet opens **Outlet Details** (6-month Recharts billing chart, data-driven insights, status mismatch alerts, shared-wall/duplicate warnings, and read-only historical visits).
- **Visits:** Two strictly separated tabs — **App-Saved Visits** (`localStorage`, clickable detail modal) and **Imported Log** (5,904 read-only records from `visit-log.csv`).
- **Reports:** Monthly billing bar chart (`Value`/`Units` toggle), outlet status donut chart, territory performance leaderboard, data quality summary, and **Export App Visits CSV**.

### Visit Capture Flow (Focused Core MVP)
```
Beat Plan / Outlets
  → Select Outlet (e.g., OA0758 Prime Mobile — Madurai)
  → Review 6-Month Billing & Insights
  → GPS Check-In (StartVisitPage — Browser Geolocation + shared-building warning)
  → Complete Outlet-Type Checklist (ChecklistPage — max 5 questions)
  → Record Visit Outcome (VisitOutcomePage — validated + confirmation modal)
  → Save & Review (persisted in LocalStorage, duplicate-protected)
```

## Quick Start (One Command on a Clean Machine)
Requires **Node.js ≥ 18**.

```bash
npm install && npm run dev
```

Open **http://localhost:5173**.

For a production build check:
```bash
npm run build
npm run preview
```

## Technology Stack
- **React 18 + Vite 6** (JavaScript)
- **Tailwind CSS 3 + Lucide React** icons
- **Recharts** (interactive billing area/bar/donut charts)
- **PapaParse** (in-browser CSV ingestion from `data/*.csv`)
- **Browser Geolocation API + `localStorage`** (zero backend/database setup required)

## Project Structure
```
intersect-bdm/
├── data/
│   ├── outlets.csv          # 820 outlet records (unmodified)
│   ├── billing-monthly.csv  # 2,142 monthly billing rows (2026-02 to 2026-07)
│   ├── visit-log.csv        # 5,904 historical visit rows (read-only)
│   └── bdms.csv             # 12 BDM territory records
├── src/
│   ├── components/          # StatusBadge, ConfirmModal, VisitProgress
│   ├── data/                # dataProcessor.js (PapaParse + normalization + insights)
│   ├── hooks/               # useAppData.js
│   ├── layouts/             # AppLayout.jsx (blue gradient menu bar + sub-toolbar + footer)
│   ├── pages/               # BeatPlanPage, HomePage, OutletListPage, OutletDetailsPage,
│   │                        # StartVisitPage, ChecklistPage, VisitOutcomePage, VisitHistoryPage, ReportsPage
│   ├── utils/               # checklists.js, formatters.js, storage.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── vercel.json              # SPA routing rewrite for Vercel
├── vite.config.js           # assetsInlineLimit: 0 so all 4 CSVs emit cleanly
├── AI-USAGE.md
└── package.json
```

## Assumptions & Data Rules
| File | Rows | Key Assumptions / Issues Found |
| --- | ---: | --- |
| `bdms.csv` | 12 | `BDM004` phone is `0`; `BDM005` phone is blank. |
| `outlets.csv` | 820 | 9 blank names; 57 blank phones; 108 missing credit days; 108 missing lat/lon; 77 blank statuses; town aliases (`Mdu`, `Madras`, `Cbe`, `Tanjore`, `Nellai`, `Tiruchirappalli`, `Tiruppur`); **no street address or `BDM Code` column**. |
| `billing-monthly.csv` | 2,142 | Covers `2026-02` to `2026-07`. Missing month rows are treated as `0` billing. |
| `visit-log.csv` | 5,904 | Mixed date formats (`DD/MM/YYYY` & `YYYY-MM-DD`); 231 blank outlet names; 811 blank durations; 534 blank purposes; 2,262 blank remarks. |

- **BDM Territory Mapping:** Because `outlets.csv` has no `BDM Code` column, outlets are assigned by matching normalized `Town` → `bdms.csv` `Territory` (all 820 matched, 0 unassigned).
- **Billing Status Rule (6 months: Feb–Jul 2026):**
  - **Active (241):** Billed in Jul 2026 and not steeply declining.
  - **Declining (38):** Billed in Jun/Jul 2026, but May–Jul units fell below 65% of Feb–Apr units.
  - **Missed Jul (50):** Billed in May or Jun 2026, zero in Jul 2026.
  - **No Recent Billing / Dormant (163):** Billed in Feb–Apr 2026, zero in May–Jul 2026. *Flagged for follow-up — never assumed closed.*
  - **No Billing (6m) (328):** Zero billing rows across all 6 supplied months.
- **Today’s Beat Queue:** Because the supplied CSVs contain no daily schedule, **Beat Plan** shows your bookmarked outlets when present, and otherwise surfaces the top 6 priority follow-up outlets for the selected BDM (clearly badged `Priority`).

## What Was Deliberately Left Out (and Why)
- **No backend / Supabase / authentication / SMS OTP / WhatsApp API:** Left out intentionally so the repo runs immediately with `npm install && npm run dev` on any clean machine with zero API keys or env setup, keeping focus on the single most valuable BDM flow.
- **No invented street addresses or fake live orders:** Missing street addresses and schedules are labeled honestly rather than fabricated.
- **No counter-level QR scan / owner OTP verification yet:** GPS alone cannot disambiguate shops sharing a building wall within ±20–50m drift. Instead of pretending GPS proves identity, the UI displays an explicit warning when nearby outlets exist (≤ 250m) and reserves `qrVerification` and `ownerConfirmation` fields in the saved visit schema.
- **No write-back to historical CSVs:** Imported visits in `visit-log.csv` remain strictly read-only to preserve audit integrity.

## What I Would Do Next
1. **Shared-wall disambiguation:** Counter-specific QR code scan or rotating owner OTP to confirm exact shopfront identity.
2. **Backend sync & auth:** Postgres/Supabase backend with phone-OTP login for multi-device BDM sync and manager dashboards.
3. **Invoice-level collections & credit aging:** Integrate real outstanding dues per outlet rather than relying solely on billing totals.
4. **Actionable follow-up routing:** Auto-create tickets for back-office blockers (`Margin`, `Credit`, `Display`, `Stock`) captured in the checklist.
5. **Real map tiles / turn-by-turn navigation:** Optional Leaflet/Mapbox integration with deep-linking to Google Maps directions (currently uses a lightweight zero-key SVG route map).

## Deploying to Vercel
1. Push this repository to GitHub.
2. Import it in **Vercel** (`Framework Preset: Vite`, Build Command: `npm run build`, Output Directory: `dist`).
3. `vercel.json` is already configured for SPA rewrites, and `vite.config.js` emits all 4 CSVs as static assets.

## Note on Unused File
- `src/pages/DashboardPage.jsx` from the initial draft was superseded by `HomePage.jsx` and `BeatPlanPage.jsx` and can be safely removed if desired (it is not imported anywhere).
