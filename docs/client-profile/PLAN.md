# Client Profile: plan

| # | Phase | Task | Status |
|---|---|---|---|
| 1 | 0 | Baseline, spec, plan; verify skill re-run on /clients | |
| 2 | 0 | `PP_TODAY` pin moved into the shared `todayCairo` (all pages, dev only) | |
| 3 | 1 | Data discovery: Failures base reuse, failure sides, peers, lifetime first and last transaction; `DATA.md` | |
| 4 | 1 | Journey page: `?client=` filter (read-only, reuses its filters), tests | |
| 5 | 2 | `signals.ts`: subject wording for services; config `peerMinClients` | |
| 6 | 2 | `profile.ts`: per-service facts from the Failures base, status, top failure reason, peers, chart series (tests first) | |
| 7 | 2 | `lib/data/client-profile.ts`: one data function reusing Level 1 and Failures caches; lifetime query | |
| 8 | 3 | `DESIGN.md` | |
| 9 | 4 | ClientHeader (back link, labels, controls, summary line) | |
| 10 | 4 | ServiceAttentionCards with row jump and highlight | |
| 11 | 4 | DailyVolumeChart | |
| 12 | 4 | ServicesTable with links | |
| 13 | 4 | States: loading, error, no traffic, new, not found | |
| 14 | 4 | Level 1 links carry the full Level 1 URL; Definitions entries | |
| 15 | 4 | Verify journeys and feature map | |
| 16 | 5 | Audit rounds, screenshots | |
| 17 | 5 | Diff review, report, push, pull request | |
