# Khati Frontend

Consumer label-check and community reporting interface built with React, Vite, React Router, Leaflet / OpenStreetMap, Recharts, and Lucide icons.

This is the **Round 1 static frontend mockup** for Aethermind 2026. It runs entirely in the browser with illustrative demo data, so the deployed link works without a backend. Live-data code paths remain in place for later rounds.

## How to run

From the `frontend` directory:

1. Install dependencies:

```bash
npm install
```

2. Environment variables (copy `.env.example` to `.env`):

```env
VITE_USE_MOCK=true
VITE_API_URL=http://127.0.0.1:8000
```

- `VITE_USE_MOCK` defaults to `true` for the Round 1 preview. Set it to `false` to call the FastAPI backend.
- `VITE_API_URL` points to the FastAPI backend origin when demo mode is off.

3. Start the development server:

```bash
npm run dev
```

4. Build for production:

```bash
npm run build
```

Preview the production build locally with `npm run preview`.

## Round 1 demo behaviour

- The scan page includes **Preview a sample result**: choose Looks OK, Needs a check, Expired, or Unreadable to see each result state instantly.
- Uploading photos in preview mode returns a sample reading rather than a live scan.
- Community reports submitted in preview mode stay in the browser and remain pending review; they are clearly labelled and do not appear on the public map.
- The map and dashboard use fictional demo reports (`is_demo`) so every screen is populated for a walkthrough.
- All demo text avoids claims of safety or authenticity. Results say "suspected", "reports received", and "please check".

## Frontend features

- **Multi-photo label scan (`/`)**: Upload or capture 1 to 5 photos, inspect extracted product, batch, MFG/EXP, BSTI presence, and reading confidence, and edit batch/date fields via `POST /evaluate`.
- **Second-read verification & batch risk**: Displays disagreement banners and highlights differing fields in the edit form when `verification.status === "disagree"`, plus a 30-day `batch_risk` badge colored by level (`low`, `medium`, `high`).
- **Ingredient flags**: Shows matched allergen chips under *Ingredient list mentions* and BFSA caution additives with source and clause when present.
- **Community reporting (`/report`)**: Submits pending reports to `POST /reports` with an interactive Leaflet pin picker, hidden `website` honeypot field, and duplicate/rate-limit/validation error handling.
- **Hotspot map (`/map`)**: Displays approved community reports and pre-approved demo reports on OpenStreetMap tiles with issue-type filters and search.
- **Brand and regulator dashboard (`/dashboard`)**: Uses `GET /stats` with Recharts bar/line charts, top batches and products tables, and an area-clustered Leaflet map.
- **Complaint draft generator**: Builds an editable complaint draft from the scan result with Copy and `.txt` download plus placeholder authority contacts to verify before use.
- **English / Bangla toggle & Speech**: Switches all UI text, verdicts, known backend reasons, and complaint drafts between English and Bangla (`localStorage` persisted), with a `Listen` button using `window.speechSynthesis` when a matching voice is available.
- **Mobile-first layout**: Responsive grids, no horizontal overflow, and minimum 44px tap targets.

## Design system

Off-white paper surfaces (`#faf6ee` / `#fffdf8`) with warm amber-brown accents (`#a9651f` / `#824a10`), warm brown text, and muted sage/brick verdict tones. Fraunces is used for display headings and Manrope for UI text.

## Environment and deployment

Vite exposes `VITE_` variables in the browser, so never place secrets or tokens in frontend `.env` files. For Vercel, set the project root to `frontend`, install with `npm install`, build with `npm run build` (output `dist`), and set `VITE_USE_MOCK=true` for the Round 1 preview. `vercel.json` rewrites routes to `index.html` for SPA navigation.

## Honest limitations

Khati checks label text only and cannot confirm authenticity. The BSTI check detects presence only; imported products may legitimately lack a BSTI mark. Vision reading can be wrong on blurry, sideways, or curved labels, so the app shows its reading, runs a second check for disagreements, and lets the user edit batch and date details. Community reports require review before appearing on the map, and dashboard statistics reflect approved reports and demo data rather than verified findings. Ingredient flags come from fixed local lists and only reflect printed label text without judging amounts or health effects.
