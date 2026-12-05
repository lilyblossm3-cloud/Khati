# Khati | খাঁটি

A shopper holding a packet of spices can usually find the brand at a glance. Finding a faint expiry stamp, matching it to the batch and describing the problem to someone else takes more work. Khati brings those steps together in Bangla and English.

**JU_PlanB · Aethermind 2026 · FMCG & Retail · Round 1 static frontend**

## Round 1 scope

This repository is the complete Round 1 submission: a static React/Vite frontend with fixture data, plus documentation. It contains no backend, database, or AI service code, and the deployed prototype makes no API or AI-service calls. The build plan and API contract in [`docs/SPEC.md`](docs/SPEC.md) describe work proposed for the Dec 11–20 window only. See the [build-window note](docs/build-window.md).

## Try the judge walkthrough

1. Open the scan screen and choose **Preview a sample result → Expired**. Compare the sample expiry date with the finding. Try **Unreadable** to see how Khati handles uncertainty.
2. Switch languages. Review the batch and dates, then open the complaint draft. The shopper decides whether to copy or download it.
3. Open Report and enter a fictional observation. It stays pending on this device. Open the map and dashboard to see how separately seeded, fictional reports are grouped.

The prototype uses sample readings even when a photo is selected. A packaging mark alone cannot establish authenticity. The dashboard shows illustrative records.

## Why start with packaged food?

A Bangladesh study covering 1,238 respondents found that 86.9% prioritized expiry dates. JU_PlanB proposes interviews with 15 shoppers and five shopkeepers in Dhaka, followed by a pilot with one brand and two retail chains. The team would measure the share of flagged batches confirmed on review and the median review time. Demand for Khati and willingness to pay still need field testing. [Study](https://doi.org/10.1002/fsn3.4366)

## Honest limits

- Khati reads label text only. It cannot confirm a product's authenticity or safety.
- The BSTI check records whether a mark is visible; it does not verify the certificate.
- Vision reading can be wrong on blurry, angled or curved labels. The demo shows the reading and lets the user correct it.
- Demo reports are pre-approved fixtures. Batch risk and dashboard numbers are illustrative, not verified findings.
- True counterfeit detection, QR verification and live brand analytics are phase 2.

## Submission materials

- [Round 1 pitch deck (seven slides)](docs/Khati-JU_PlanB-pitch.pdf)
- [Video recording guide](docs/pitch.md)
- [Project spec and proposed build plan](docs/SPEC.md)
- [Build-window note](docs/build-window.md)
- [Local setup and Vercel deployment](frontend/README.md)

## Implementation and attribution

React, React Router and Vite power the interface. Leaflet, React Leaflet and OpenStreetMap provide maps, Recharts draws charts, and Lucide supplies icons. Browser storage holds pending sample reports. No image-analysis service is connected.

### AI assistance

The team used the following AI tools while preparing this submission. The deployed Round 1 prototype does not call any AI model.

| Tool | Use |
|---|---|
| OpenAI Codex | Preliminary-round code and documentation edits; pitch materials. |
| Google Antigravity | Frontend implementation and prototyping. |
| Claude (Anthropic) | Planning, prompt writing and review. |
| Google Gemini | Planned label-reading API for the Dec 11–20 build only; not connected in Round 1. |

### Asset credits

- **Fraunces** and **Manrope** are served through Google Fonts. Licenses are in [`frontend/public/licenses/fonts.txt`](frontend/public/licenses/fonts.txt).
- **OpenStreetMap** contributors supply the map tiles used by Leaflet.
- **Leaflet**, **React Leaflet**, **Recharts** and **Lucide** are used under their respective open-source licenses.
- Product names, readings, reports and design scenarios are fictional demo data. No real user, testimonial or partnership is depicted.

The team is responsible for all submitted work.
