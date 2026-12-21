# Valify Product Pulse: Project Context

Read this file and `docs/bigquery-kb.md` at the start of every task, then confirm details in BigQuery directly. For the full system handover and next steps, see `HANDOVER.md`.

## What we are building

Valify Product Pulse is an internal product analytics dashboard for Valify, a RegTech company (eKYC, identity verification, KYB, sanctions screening) in the MENA region.

- Product Pulse has several layers. Each page answers one question and leads to one decision.
- Planned pages:
  1. **Pulse:** is anything on fire, and what changed?
  2. **Service Performance:** which service is degrading, and is it our fault?
  3. **Journey:** where do users fall out, and who feels it worst?
  4. **Definitions:** what does each number mean?
- We are building page 2 only, Service Performance. The full structure will become clearer as we iterate. Build so new pages and data sources can be added without rework.

## Users

Product and Tech teams. They open this page when something looks wrong and need to know in a few seconds which service to look at.

## Data

- All data comes from Valify's BigQuery (project `valify-cloud`, location `europe-west1`).
- `docs/bigquery-kb.md` is the starting guide: how the data is organized and how to query it. It is not the full picture.
- `docs/azure-wiki-error-codes.md` holds error code definitions copied from the Valify Azure DevOps wiki.
- `docs/error-code-fault-mapping.md` lists which error codes still need a fault owner.
- Find what you need by querying BigQuery directly: list datasets and tables, read schemas, and run small sample queries to confirm what each field contains.
- If BigQuery and the knowledge base disagree, trust BigQuery, say so, and update the knowledge base.

## Rules

- Never guess a table, field, metric, or threshold. Every value must be confirmed by a query. If something cannot be confirmed, stop and ask.
- Mask client names by default.
- Plain English. No em dashes or en dashes in any text.
- Never use color alone to show status. Always pair color with an icon and text.

## Decisions so far (2026-11-29)

| Topic | Decision | Source |
|---|---|---|
| Hosting | Vercel | Project owner |
| Data freshness | Cached results, refreshed every 12 hours, plus an on-demand refresh button | Project owner |
| What "degrading" means | Volume or success rate. They get separate views | Project owner |
| Views | Success, latency, and volume as separate views, possibly subpages | Project owner |
| Latency | Not shown until `last_updated` minus `time` is confirmed as response time (KB Open Question #23) | Pending engineering |
| Thresholds | Loose on purpose: Worse at -2 points, Better at +2 points, volume flagged at -50% or +100%, at least 100 calls in both periods. See `config/thresholds.ts` | Project owner asked Claude to choose, "not super strict" (2026-11-29) |
| Default date range | Last 30 complete Cairo days vs the 30 days before (the design's default). Presets 7, 30, 90, custom | Design handoff |
| Day boundaries | Africa/Cairo, matching the Contract Management portal | Built 2026-11-29 |
| Design | Claude Design handoff in `design/service-performance/`. Differences listed in `docs/design-gaps.md` | Project owner |
| Design tokens | Valify tokens from the handoff, in `styles/tokens.css` | Design handoff |
| Fault mapping ("Cause" column) | Only 5015 is confirmed. What is missing is in `docs/error-code-fault-mapping.md` | Pending project owner |
| Sign-in (2026-12-21) | Google only, verified @valify.me, plus an access list. Roles: super admin (server setting), admin (refresh and manage viewers), viewer (read only). All pages or nothing. See HANDOVER 7.5 | Project owner |
| Hosting plan (2026-12-21) | Stay on Vercel Hobby for now | Project owner |
