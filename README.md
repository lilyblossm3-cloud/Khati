# Khati | খাঁটি

A shopper holding a packet of spices can usually find the brand at a glance. Finding a faint expiry stamp, matching it to the batch and describing the problem to someone else takes more work. Khati brings those steps together in Bangla and English.

**JU_PlanB · Aethermind 2026 · FMCG & Retail · Round 1 static frontend**

## Try the judge walkthrough

1. Open the scan screen and choose **Preview a sample result → Expired**. Compare the sample expiry date with the finding. Try **Unreadable** to see how Khati handles uncertainty.
2. Switch languages. Review the batch and dates, then open the complaint draft. The shopper decides whether to copy or download it.
3. Open Report and enter a fictional observation. It stays pending on this device. Open the map and dashboard to see how separately seeded, fictional reports are grouped.

The prototype uses sample readings even when a photo is selected. A packaging mark alone cannot establish authenticity. The dashboard shows illustrative records.

## Why start with packaged food?

A Bangladesh study covering 1,238 respondents found that 86.9% prioritized expiry dates. JU_PlanB proposes interviews with 15 shoppers and five shopkeepers in Dhaka, followed by a pilot with one brand and two retail chains. The team would measure the share of flagged batches confirmed on review and the median review time. Demand for Khati and willingness to pay still need field testing. [Study](https://doi.org/10.1002/fsn3.4366)

## Submission materials

- [Seven-slide pitch deck](docs/Khati-preliminary.pdf)
- [Timed video walkthrough](docs/pitch.md)
- [Local setup and Vercel deployment](frontend/README.md)

## Implementation and attribution

React, React Router and Vite power the interface. Leaflet, React Leaflet and OpenStreetMap provide maps, Recharts draws charts, and Lucide supplies icons. Browser storage holds pending sample reports. No image-analysis service is connected. OpenAI Codex assisted with the preliminary-round edits and pitch materials. Earlier project notes are retained in docs/. The team should confirm prior AI and asset credits before submission.
