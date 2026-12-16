# Baseline (before Clients Portfolio)

Taken on 2026-12-16 at commit `7703b07` (the default branch `claude/zen-curie-ygc18s`; there is no `main`).

| Check | Command | Result |
|---|---|---|
| Tests | `npm test` | 8 files, 130 tests, all passed |
| Lint | `npm run lint` | No problems |
| Types | `npx tsc --noEmit` | No errors |
| Build | `npm run build` | Passed. Routes: `/`, `/failures`, `/journey`, `/journey/[client]/[product]`, `/journey/how-we-count`, `/service-performance`, `/api/journey/warm` |

Nothing failed before this work started.
