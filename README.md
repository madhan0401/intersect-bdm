# Intersect — BDM Field Visit Management System

A practical, client-side React + Vite web application built for Business Development Managers (BDMs) visiting Apple iPhone retail outlets across Tamil Nadu.

## Problem Statement
Around 820 outlet records exist across 12 Tamil Nadu territories, yet fewer than 300 bill in a given month (457 active in Feb 2026 → 279 active in Jul 2026). Existing visit logs lack structured conversation capture, contain missing fields and cross-territory entries, and rely on GPS assumptions that break when multiple shops share the same building. This app helps BDMs prioritize follow-ups, review 6-month billing history before walking in, capture structured visits (≤ 5 questions), and persist reliable visit records.

## Core User Journey
```
BDM Dashboard
  → Select Outlet (Outlet List or Dashboard)
  → View 6-Month Billing History & Insights (Outlet Details)
  → Start Visit & Capture Browser GPS
  → Complete Outlet-Type Business Checklist (max 5 questions)
  → Record Visit Outcome (validated + confirmation modal)
  → Save & Review in Visit History (persisted in LocalStorage)
```

## Features
- **BDM Dashboard:** Assigned outlets, app-created Today's Plan (clearly separated from CSV data), completed/pending counts, active vs. follow-up outlets, search, status/town filters, and recent activity.
- **Outlet List:** All 820 real records from `outlets.csv`, search by name/code/town, filter by billing status or BDM, sort by 6-month billing, latest billing, name, or last visit, and bookmark into Today's Plan.
- **Outlet Details:** Master metadata (explicitly noting missing street addresses), derived town→territory BDM mapping, Recharts 6-month billing chart (Value ₹ / Units toggle), total & latest billing, MoM change, data-driven insights, shared-wall/duplicate warnings, read-only imported visits, and **START VISIT**.
- **Start Visit & GPS:** Captures session timestamp and requests real Browser Geolocation (`lat`, `lon`, `accuracy`, distance from CSV pin when available) with clear error states if denied. Explicitly notes the **shared-building GPS limitation** and reserves future `qrVerification` and `ownerConfirmation` fields.
- **Business Visit Checklist:** Maximum **5 questions**, tailored to actual CSV `Type` values (`Premium Reseller`, `Mobile Specialist`, `General Trade`, `Multi-Yard`), mobile-friendly inputs, draft saving.
- **Visit Outcome:** Summary, conditional payment/order amounts, problems, agreed actions, follow-up date, validation, and confirmation modal before saving.
- **Visit History:** Two separate tabs — **App-Saved Visits** (LocalStorage, clickable full detail modal) and **Imported Log** (5,904 read-only records from `visit-log.csv`).

## Technology Stack
- React.js 18 + Vite 6 (JavaScript)
- Tailwind CSS 3 + Lucide React icons
- Recharts (interactive 6-month billing charts)
- PapaParse (CSV ingestion & parsing from `data/*.csv`)
- Browser Geolocation API + `localStorage` persistence (zero backend/Supabase required)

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
│   ├── layouts/             # AppLayout.jsx (sidebar + mobile bottom nav)
│   ├── pages/               # Dashboard, OutletList, OutletDetails, StartVisit, Checklist, VisitOutcome, VisitHistory
│   ├── utils/               # checklists.js, formatters.js, storage.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── vercel.json              # SPA routing rewrite for Vercel
├── vite.config.js           # assetsInlineLimit: 0 so all 4 CSVs emit cleanly
└── package.json
```

## Installation & Running Locally
Requires **Node.js ≥ 18**.

```bash
npm install
npm run dev
```

Open **http://localhost:5173**.

For a production build check:
```bash
npm run build
npm run preview
```

## Dataset Inspection & Data Rules
| File | Rows | Key Columns | Notable Issues Found |
| --- | ---: | --- | --- |
| `bdms.csv` | 12 | `BDM Code`, `Name`, `Territory`, `Phone`, `Joined` | `BDM004` phone is `0`; `BDM005` phone is blank. |
| `outlets.csv` | 820 | `Outlet Code`, `Outlet Name`, `Type`, `Town`, `Owner Name`, `Phone`, `Onboarded`, `Credit Days`, `Latitude`, `Longitude`, `Status` | 9 blank names; 57 blank phones; 108 missing credit days; 108 missing lat/lon; 77 blank statuses; town aliases (`Mdu`, `Madras`, `Cbe`, `Tanjore`, `Nellai`, `Tiruchirappalli`, `Tiruppur`); **no street address or `BDM Code` column**. |
| `billing-monthly.csv` | 2,142 | `Outlet Code`, `Month`, `Units`, `Value` | Covers `2026-02` to `2026-07`. Missing month rows are treated as 0 billing. Zero duplicate `(Outlet, Month)` pairs. |
| `visit-log.csv` | 5,904 | `Visit ID`, `BDM Code`, `BDM Name`, `Outlet Code`, `Outlet Name`, `Visit Date`, `Check In`, `Duration (mins)`, `Purpose`, `Remarks` | Mixed date formats (`DD/MM/YYYY` & `YYYY-MM-DD`); 231 blank outlet names; 811 blank durations; 534 blank purposes; 2,262 blank remarks. |

### Billing Classification Rule (6 Months: Feb–Jul 2026)
- **Active (241 outlets):** Billed in Jul 2026 and not steeply declining.
- **Declining (38 outlets):** Billed in Jun/Jul 2026, but May–Jul units fell below 65% of Feb–Apr units.
- **Missed Jul (50 outlets):** Billed in May or Jun 2026, zero billing in Jul 2026.
- **No Recent Billing / Dormant (163 outlets):** Billed in Feb–Apr 2026, zero in May–Jul 2026. *Flagged for follow-up — never assumed permanently closed.*
- **No Billing (6m) (328 outlets):** Zero billing rows across all 6 supplied months.

### BDM Territory Mapping
Because `outlets.csv` has no `BDM Code` column, outlets are assigned by matching normalized `Town` → `bdms.csv` `Territory`. All 820 outlets matched a valid BDM (0 unassigned).

## Limitations & Features Deliberately Excluded
- **No street addresses or daily schedules in supplied CSVs:** Street addresses are clearly marked unavailable; Today's Plan is user-created in `localStorage` rather than invented.
- **GPS alone cannot confirm exact shopfront identity:** Three outlets can share one building within normal GPS drift. QR scan / owner confirmation fields are prepared in the saved record model (`qrVerification`, `ownerConfirmation`) for future rollout.
- **No backend / Supabase / auth / SMS OTP / WhatsApp API:** Excluded deliberately to keep setup zero-friction and match the MVP scope (`npm install && npm run dev`, `localStorage` persistence).
- **Read-only historical CSVs:** Imported visits in `visit-log.csv` are never modified or overwritten.

## Future Improvements
1. Counter-specific QR code scan or rotating owner OTP to disambiguate shared-wall shops.
2. Backend database (e.g., Postgres/Supabase) with phone-OTP authentication for multi-device sync across BDMs.
3. Invoice-level outstanding dues ledger and credit aging warnings.
4. Back-office ticketing triggered from recorded blockers (`Margin`, `Credit`, `Stock`).

## Deploying to Vercel
1. Push this folder to a GitHub repository.
2. Import the repository in **Vercel** (`Framework Preset: Vite`, Build Command: `npm run build`, Output Directory: `dist`).
3. `vercel.json` is already configured for SPA route rewrites, and `vite.config.js` emits all 4 CSVs as static assets.

## Testing Summary (Executed Locally)
- `npm install` — passed (171 packages, 0 vulnerabilities).
- `npm run build` — passed (all 4 CSV assets emitted under `dist/assets/`).
- PapaParse data check — verified exact counts (`12` BDMs, `820` outlets, `2,142` billing rows, `5,904` visits), `0` unmatched towns, billing classification totals summing to `820` (`241/38/50/163/328`), and `≤ 5` checklist questions for all 4 outlet types.
- LocalStorage persistence check — verified `saveCompletedVisit()` persists new records and blocks duplicate submissions.
