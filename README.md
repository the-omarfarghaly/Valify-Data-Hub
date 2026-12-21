# Valify Product Pulse

Internal product analytics dashboard for Product and Tech teams. Built with Next.js (App Router, TypeScript), reading Valify's BigQuery on the server.

Start with `HANDOVER.md` (full guided handover), then `CONTEXT.md` (goals, rules, decisions) and `docs/bigquery-kb.md` (how the data works).

## Run locally

1. Install Node 20 or later.
2. Copy the env template and add the service account key:
   ```bash
   cp .env.example .env.local
   ```
   Set `GOOGLE_SERVICE_ACCOUNT_KEY` to the service account JSON, either on one line or base64 encoded:
   ```bash
   base64 -w0 service-account.json
   ```
   The account needs read-only roles only: BigQuery Data Viewer and BigQuery Job User on `valify-cloud`.

   **No service account?** A personal Google login also works (see "Credentials: personal Google login" below).
3. Install and start:
   ```bash
   npm install
   ```
   ```bash
   npm run dev
   ```
4. Open http://localhost:3000. It redirects to `/service-performance`.

Never commit `.env.local` or any key file. `.gitignore` already excludes them.

## Deploy (Vercel)

1. In Vercel, import the GitHub repository `the-omarfarghaly/Valify-Data-Hub`. The framework preset is Next.js and the defaults work.
2. In Project > Settings > Environment Variables, add `GOOGLE_SERVICE_ACCOUNT_KEY` (and any optional `BQ_*` overrides from `.env.example`) for Production and Preview.
3. Add the sign-in settings (`DATABASE_URL` from the Neon integration, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SUPER_ADMIN_EMAIL`, `CRON_SECRET`). Steps are in `HANDOVER.md` 7.5. Until they are set, every page stays locked.
4. Every push to the production branch deploys automatically. The build creates or updates the sign-in tables first.

CLI alternative:
```bash
npx vercel link
```
```bash
npx vercel env add GOOGLE_SERVICE_ACCOUNT_KEY production
```
```bash
npx vercel deploy --prod
```

## Credentials: personal Google login

Current setup, because a service account could not be created (2026-11-29). The page queries BigQuery as the person who logged in, with that person's access.

1. Install the Google Cloud CLI: https://cloud.google.com/sdk/docs/install
2. Log in with your Valify Google account (a browser window opens):
   ```bash
   gcloud auth application-default login
   ```
3. Encode the credential file it created (Mac shown; on Linux use `base64 -w0`):
   ```bash
   base64 -i ~/.config/gcloud/application_default_credentials.json | pbcopy
   ```
   On Windows the file is `%APPDATA%\gcloud\application_default_credentials.json`.
4. In Vercel, set `GOOGLE_SERVICE_ACCOUNT_KEY` to that value (Sensitive, Production and Preview), then redeploy.

Know the trade-offs:
- Everyone who opens the page queries as you, and query costs show under your name.
- It stops working if your access changes, you leave, you revoke the login, or your company forces Google re-authentication. The Vercel logs then say "Google login expired". Repeat steps 2 to 4.
- Running `gcloud auth application-default revoke` on your computer also breaks the page.
- Switch to a service account when an IAM admin can create one; no code change is needed.

## Where things live

| What | Where |
|---|---|
| Pages | `app/<page-name>/page.tsx`. Service Performance is `app/service-performance` |
| BigQuery client (read-only, server only, cost cap) | `lib/bigquery/client.ts` |
| Caching (12 hour refresh, on-demand refresh) | `lib/bigquery/cache.ts` |
| Queries and typed data functions | `lib/data/<page-name>.ts`. Service Performance SQL is `SERVICE_PERFORMANCE_SQL` in `lib/data/service-performance.ts` |
| Status thresholds (Worse, Better, volume flags, minimum calls) | `config/thresholds.ts` |
| Error code categories for the Failures page (proposed) | `config/error-categories.ts`, facts in `docs/error-codes.md` |
| Design tokens and theme (light, dark) | `styles/tokens.css`, motion in `styles/pulse.css` |
| Design handoff and known differences | `design/service-performance/`, `docs/design-gaps.md` |
| Status logic (pure, no I/O) | `lib/service-performance/view-model.ts` |
| URL filters (`?env=&period=&from=&to=`) | `lib/service-performance/filters.ts` |
| Page components | `components/pulse/` (shared frame), `components/service-performance/` |
| Data knowledge | `docs/bigquery-kb.md`, `docs/azure-wiki-error-codes.md` |

## Adding a page or data source

1. Add `lib/data/<page>.ts` with one typed function. Write SQL with `@named` parameters, run it through `runQuery`, and wrap it with `cached(...)`.
2. Add `app/<page>/page.tsx` as a server component that calls that function.
3. Confirm every table, field and value in BigQuery first, and record what you learn in `docs/bigquery-kb.md`.

## Sharing a view

The filters live in the URL, for example `/service-performance?env=stage&period=7` or `/service-performance?period=custom&from=2026-11-01&to=2026-11-28`. Copy the address bar to share.

## Data freshness and cost

- Results are cached for 12 hours. **"Refresh now" and a browser reload** (F5, Cmd+R, the reload button) clear the cache and query BigQuery again, so the "Updated" time changes (owner decision, 2026-11-30). Filter changes and links use the cache. Each refresh is a new BigQuery query (about 1.8 GB for Service Performance, 2.7 GB for Failures). The logic is in `components/service-performance/RefreshButton.tsx`, using `refreshAll()` in `lib/bigquery/cache.ts`.
- The source tables are not partitioned, so a query's cost depends on the columns it reads, not the date range. The Service Performance query scans about 1.8 GB. Each query is capped at 5 GiB (`BQ_MAX_BYTES_BILLED`).
