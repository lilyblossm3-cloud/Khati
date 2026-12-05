# Khati: Project Spec

Built for Aethermind by BRAC University (Round 1). Deadline: Dec 5, 2026, 11:59 PM BST.

## Status

The Round 1 submission is the static frontend in `frontend/`. It uses fixture data and makes no API or AI-service calls. Every backend, database, and AI item below is a plan for the Dec 11–20 build window only; none of it is included in this repository. See [`build-window.md`](build-window.md).

## One-line pitch
We help Bangladeshi consumers check suspected counterfeit and expired FMCG products (oil, spices,
baby food, cosmetics) by photographing the label, and we map community reports
of suspicious products.

## Scope (proposed for the Dec 11–20 build)
IN:
1. Upload or take 1 to 5 photos of a product (front, batch/dates side, BSTI side, other).
2. A vision API extracts: product name, category, batch number, MFG date, EXP date,
   BSTI mark seen (yes/no), ingredient text, and confidence. All output is in English
   with Western digits.
3. A second, separate vision read (verifier) re-reads only batch number and dates.
   If the two readings disagree, confidence drops and the user is asked to check.
4. A rule engine returns a verdict (EXPIRED, SUSPICIOUS, LOOKS_OK, UNREADABLE)
   with a list of reasons.
5. "Is this correct?" step: the user can correct the batch number and dates;
   the verdict is recalculated by the backend rule engine (POST /evaluate).
6. Batch risk: if the scanned batch number matches approved community reports,
   show "reports received" with counts and a level (none/low/medium/high).
7. Community report form (product name, optional batch number, issue type,
   location, optional note). No photo upload. New reports start as "pending"
   and appear on the map only after admin approval. Demo reports are pre-approved.
8. Hotspot map and list of approved reports.
9. Brand and regulator dashboard (demo data): counts by issue type, by week,
   top batches and products, and a map with circles by area.
10. Complaint generator: builds an editable complaint text from the scan result.
    Copy and download only. Nothing is sent automatically.
11. Ingredient flags: allergens matched from a fixed list in plain code, and
    "listed for caution" additives matched from a human-verified list.
12. English/Bangla interface toggle and a "Listen" button (browser speech) for
    the result, where a Bangla voice is available.
13. Abuse protection: rate limits, upload guards, duplicate-report blocking,
    honeypot field.

OUT (phase 2, say so openly in README and pitch):
- True counterfeit detection (needs brand data we do not have).
- Verifying that a BSTI certification number is real (we only check presence).
- Barcode check-digit validation and clone detection across locations.
- QR verification and live brand analytics (the dashboard uses demo and approved data only).
- User accounts and login. (Admin approval uses one token header only.)
- Shop trust scores or naming shops publicly. Never build this.
- Price-anomaly detection, offline OCR.

## Proposed architecture (not included in this repository)
Frontend (React + Vite, Vercel)
  -> Backend API (Python FastAPI, Render)
       - /analyze: images -> Gemini vision API -> structured JSON -> verifier -> rule engine
       - /evaluate: corrected fields -> rule engine
       - /reports, /batches, /stats: community reports (SQLite)
  -> Map: Leaflet + OpenStreetMap (no API key)
  -> Charts: Recharts

## Repo structure
frontend/   static web app (Round 1 submission)
docs/       SPEC.md, build-window.md, pitch.md, Khati-JU_PlanB-pitch.pdf
backend/    planned FastAPI app for Dec 11–20; not in this repository

## Proposed API contract (not included in this repository)

POST /analyze (multipart form, repeated field "images", 1 to 5 files)
Limits: max 5 files, max 5 MB per file, max 25 MB total, only jpeg/png/webp.
Rate limit: 10 requests per minute per IP (429 when exceeded).
Fields found on any photo are merged into one result. If photos disagree on a
value, return the most legible one, lower the confidence, and add a reason
noting the conflict.
Errors: 400 for no files, more than 5 files, a non-image file, or a file or
total over the size limit; 429 for rate limit; 502 for a Gemini error; 504 for a timeout.
Response 200:
{
  "extracted": {
    "product_name": string | null,
    "category": "oil" | "spice" | "baby_food" | "cosmetic" | "other" | null,
    "batch_no": string | null,          (batch code only, never a date)
    "mfg_date": "YYYY-MM-DD" | "YYYY-MM" | null,
    "exp_date": "YYYY-MM-DD" | "YYYY-MM" | null,
    "bsti_mark_seen": boolean,
    "confidence": number (0 to 1),
    "date_text_raw": string | null      (optional: stamp text as read, in English)
  },
  "verdict": "EXPIRED" | "SUSPICIOUS" | "LOOKS_OK" | "UNREADABLE",
  "reasons": [string],
  "verification": {
    "status": "agree" | "disagree" | "skipped",
    "fields_disagreeing": [string]      (e.g. ["exp_date"])
  },
  "batch_risk": null | {
    "batch_no": string,
    "report_count": int,                (approved reports only)
    "last_30_days": int,
    "issue_types": {"expired": 2, ...},
    "level": "none" | "low" | "medium" | "high"
  },
  "ingredients": {
    "text": string | null,
    "allergens": [string],              (e.g. ["milk", "egg"])
    "caution_additives": [{"name": string, "source": string, "clause": string}]
  }
}

POST /evaluate (JSON)
Body: {"extracted": { same shape as above }}
Response 200: {"verdict": ..., "reasons": [string]}
Errors: 422 for invalid shapes or unparseable dates.

GET /reports -> approved reports only:
  [{id, product_name, batch_no, issue_type, lat, lng, note, created_at, is_demo}]
  (newest first)
  Optional filter: GET /reports?batch_no=ABC123  (case-insensitive, exact)
POST /reports (JSON) -> created report, status 201, saved with status "pending"
  Required: product_name (1-120 chars), issue_type, lat (-90..90), lng (-180..180)
  Optional: batch_no (max 50 chars), note (max 500 chars),
            website (honeypot, must stay empty)
  issue_type: expired | counterfeit_suspected | adulterated | no_batch_info | other
  Errors: 422 invalid input; 409 duplicate (same IP hash + product_name + batch_no
  within 24 hours); 429 rate limit (20 per minute per IP).
  If the honeypot "website" is filled: return 200 and save nothing.
  Store only a hash of the IP, never the raw IP.
PATCH /reports/{id}/approve
  Header X-Admin-Token must equal env ADMIN_TOKEN. 401 or 403 otherwise.
GET /batches/{batch_no} -> the same batch_risk object (approved reports only)
GET /stats -> {
  "total_reports": int,                 (approved)
  "pending_reports": int,
  "by_issue_type": {"expired": 3, ...},
  "top_batches": [{"batch_no": string, "product_name": string, "count": int}],
  "top_products": [{"product_name": string, "count": int}],
  "by_area": [{"lat": float, "lng": float, "count": int}],   (lat/lng rounded to 2 decimals)
  "by_week": [{"week": "2026-W49", "count": int}]
}
GET /health -> {"status": "ok"}

## Batch risk levels (constants in code)
none = 0 approved reports, low = 1, medium = 2 to 3, high = 4 or more.
Wording: "Reports received", never state that a batch is confirmed counterfeit.

## Rule engine (planned: backend/app/rules.py)
Inputs: the "extracted" object plus today's date (an argument, so tests control it).
Rules, applied in order, collecting reasons:
1. If confidence < 0.4 or both dates are null -> UNREADABLE.
2. If exp_date < today -> EXPIRED.
3. If exp_date < mfg_date -> SUSPICIOUS ("expiry before manufacture").
   Rules that need mfg_date are skipped silently when mfg_date is null.
4. If shelf life (exp minus mfg) is outside a plausible range for the category
   (e.g. oil 6-36 months, baby food 6-30 months) -> SUSPICIOUS.
5. If batch_no is null -> SUSPICIOUS ("no batch number found").
6. If bsti_mark_seen is false, add an informational note to reasons only
   (e.g. "No BSTI mark visible; imported products may not carry one").
   This never changes the verdict by itself.
7. Otherwise LOOKS_OK.
Verdict priority: EXPIRED > SUSPICIOUS > UNREADABLE > LOOKS_OK.
Month-only dates count as the last day of that month for expiry.
Date parsing must handle: YYYY-MM-DD, YYYY-MM, 12/2026, DEC 2026, 12-12-26,
12.12.2026. Unparseable dates are treated as null and must never crash.

## Verifier (planned backend)
After the main extraction, make a second, separate vision call that re-reads ONLY
batch_no, mfg_date, exp_date from the same images. Compare both readings.
- Same values: status "agree".
- Different values: status "disagree", list the fields, lower confidence, and add
  the reason "Two readings disagree, please check the highlighted fields."
- Second call fails or times out: status "skipped" and continue normally.
The verifier is a second check, not a guarantee of correctness.

## Ingredient flags (planned backend)
- The vision call also returns "ingredients_text" (raw printed ingredient list or null).
- backend/app/data/allergens.json: fixed list (milk, egg, peanut, tree nuts,
  wheat/gluten, soy, fish, shellfish, sesame, mustard) with English and Bangla
  keywords. Matching is plain Python code, case-insensitive. The AI never decides
  allergens or harm.
- backend/app/data/additives.json: schema
  [{"name", "aliases": [], "source", "clause", "verified": false}].
  Starts EMPTY. Every entry must be copied by hand from the official BFSA Food
  Additives Use Regulations 2017 (the "use with caution" schedule) and checked by a
  human before verified=true. The matcher uses only verified=true entries.
- Wording: "Ingredient list mentions: milk" and
  "Listed for caution in BFSA regulation, please check". Never "harmful" or make a safety claim.
- Labels do not show amounts, so we never judge quantity.

## Complaint generator (frontend)
- "Prepare complaint" button on the result card opens an editable text with:
  product, batch, MFG/EXP, reasons, date, and the user's location/shop note.
- Buttons: Copy and Download .txt. Nothing is sent automatically.
- Text must say "suspected issue, please investigate".
- Authority names and contacts live in src/config/authorities.js as placeholders
  with the comment "VERIFY on official sites before demo".

## Dashboard (frontend, /dashboard)
- Uses GET /stats. Title: "Brand and regulator view (demo data)".
- Subtitle: "Reports received, not verdicts".
- Shows totals, bar chart by issue type, line chart by week, tables of top batches
  and products, and a Leaflet map with circles sized by count.
- Handle loading and error states.

## Language (frontend)
- English/Bangla toggle for all labels, buttons, verdict text and reasons
  (a simple i18n object). Bangla wording must be just as cautious as English.
- "Listen" button uses window.speechSynthesis with lang "bn-BD". If no Bangla
  voice exists, hide the button and show a small note.

## Wording rules (frontend and planned backend)
- Never state that a result proves authenticity or safety. Use "suspected",
  "reports received" and "please check". LOOKS_OK means "no problems found on
  the label".
- Never name, rate or score shops.
- After submitting a report, show "Report received, pending review" because new
  reports are not visible on the map until approved.
- Always show the limitations note next to a result.

## Demo data rules
- Demo reports must use fictional brand names, never real companies.
- Demo reports always have is_demo=true, status "approved", and the note
  "demo data". The UI shows a "Demo" tag.
- Seed 15 to 20 demo reports across several batches and areas.

## Rules for any agent working on this repo
- Build ONLY what is requested. No extra features.
- Only modify files inside the folder named in the task.
- Follow this spec for limits (max 5 images per scan).
- Never hardcode API keys or tokens. Use environment variables loaded from .env.
  .env is git-ignored. Provide .env.example with placeholder values only
  (GEMINI_API_KEY, GEMINI_MODEL, ADMIN_TOKEN).
- Never print or log secrets.
- Every function in the rule engine needs pytest tests. Tests must mock Gemini
  and the network.
- Keep dependencies minimal and listed in requirements.txt / package.json.
- Do not run long-running commands (servers, hanging test runs) and do not wait
  on them; the human runs and tests the code.
- Do NOT run git add, git commit, git push or any other git command. The human
  commits. After each step write "STEP N DONE", the list of changed files, and how
  to test it.
- Do not claim anything is "verified" that was not actually run.
- Update this spec if you change an endpoint or a field.

## Honest limitations (must appear in README and pitch)
- Detection is based on label text only. We cannot confirm a product's authenticity.
- BSTI check is presence only; imported products may legitimately lack it.
- Vision reading can be wrong on blurry, sideways or curved labels. The app shows
  what it read, runs a second check, and lets the user correct it.
- The second check flags disagreements; it does not guarantee correctness.
- Reports are reviewed by an admin before they appear on the map. Demo reports
  are pre-approved. Batch risk and dashboard numbers come from approved reports
  and demo data, not from verified findings.
- Ingredient flags come from fixed lists and only show what the label mentions.
  We do not judge amounts or health effects.
- Brand data integration, clone detection and QR verification are phase 2.

## Accuracy report
After the Dec 11–20 build, run backend/eval/accuracy.py on 15 to 20 real products with a ground_truth.csv
(image_files, batch_no, mfg_date, exp_date). Publish per-field exact-match
percentages, null counts and mismatches in the README and the deck. Do not claim
a number that was not measured.

## AI tools and APIs

The team's project records list the following tools. The deployed Round 1 prototype does not call any AI model.

- **OpenAI Codex:** preliminary-round code and documentation edits; pitch materials.
- **Google Antigravity:** frontend implementation and prototyping.
- **Claude (Anthropic):** planning, prompt writing and review.
- **Gemini vision API:** planned label-text extraction and second-read verifier for the Dec 11–20 build only; not connected in Round 1.

## Planned implementation notes (Dec 11–20, not in this repository)
- /analyze also returns ingredients: {text, allergens, caution_additives, note}. Allergens and caution additives are local list matches (no safety judgement); caution additives use only verified entries from backend/app/data/additives.json (empty by default).
- Upload guard (planned): max 5 images, max 5 MB each, max 25 MB total, only jpeg/png/webp.
- Report abuse protection (planned): POST /reports stores pending + IP hash only; honeypot website returns 200 and stores nothing; duplicate (same IP hash + product_name + batch_no within 24h) returns 409; GET /reports shows approved only; PATCH /reports/{id}/approve requires X-Admin-Token.
- GET /stats and GET /batches/{batch_no} aggregate approved reports only. Demo seed reports are approved and marked demo data.
