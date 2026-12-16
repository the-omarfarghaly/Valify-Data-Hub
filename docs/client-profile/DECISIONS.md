# Client Profile: decisions

Level 1's decisions (`docs/clients-portfolio/DECISIONS.md`) still apply unless changed here.

## P-01 Branch and base
- Level 1's pull request (#5) is not merged, so `feature/client-profile` starts from `feature/clients-portfolio` and its pull request targets that branch.

## P-02 "Today" pin for every page in development
- **Why:** pages opened from the client page (Failures) compute their own default range from today. During verification after Cairo midnight they asked for a different range than the saved fixtures.
- **Choice:** `PP_TODAY` moves into the shared `todayCairo` (ignored in production builds, tested). Level 1's Clients-only `clientsToday` is removed, so there is one pin.

## P-03 Journey gets a client filter, not a service filter
- **Evidence:** the Journey URL took env, period, from, to, source and open; no client or service. Failures already takes `client` and `service`.
- **Choice:** a minimal read-only `?client=` on `/journey`: only that client's rows are shown, with "Showing {client} only." and a "Show all clients" link; the filter survives Journey's own filter changes. It matches the client across its account names (Level 1 grouping), so `klivvr-CF` also finds Journey's older "Klivvr" rows. The summary sentence and the empty-period state still describe all clients.
- **No service filter on Journey:** Journey rows are client products (bundles), each a flow of several services, not single services. "View journey" therefore filters by client only.
- **Reverse:** `lib/journey/period.ts`, `lib/journey/page-model.ts`, `app/journey/page.tsx`, `components/journey/JourneyFilters.tsx`.

## P-04 Peer sentence when other clients rose
- **Evidence:** real data has the case the prompt does not cover: Safe live bundle's liveness_detection dropped from 78% to 70% while other clients rose to 73%.
- **Choice:** a third fact sentence, "Other clients using {service} rose to {X}%.", when other clients rose by 2 points or more. Below 2 points either way: "stayed at". Down 2 or more: "also dropped, to". Peer sentences need at least 3 other clients with calls in the range (`peerMinClients`) and earlier calls to compare.

## P-05 "Our side" and "User side"
- **Evidence:** BigQuery has no side field. The Failures page's categories (`config/error-categories.ts`) define who can fix a failure.
- **Choice:** "Our side" for Valify platform, "User side" for user capture or input. No label for third-party provider, client integration, legitimate decline, no error code or owner not confirmed (the categories are still marked proposed on the Failures page).

## P-06 Card sentences name the service
- **Choice:** Level 1's sentences with the service named, from the same functions (`signals.ts`, `subject`): "Success rate for ocr dropped from 94% to 87% compared with the previous 30 days", "Volume for ocr dropped 41% compared with the previous 30 days", "No traffic for ocr in the last 9 days". Service names stay as stored (Level 1 C-17). The comparison phrase stays in the success rate sentence for consistency with Level 1 (C-09 of Level 1 kept full phrases).
- No traffic for a service is labelled "Service stopped" (signal label and Definitions page).

## P-07 First transaction
- **Choice:** the lifetime query returns the first and last call. The page shows the last one (summary line and the no-traffic state). The first is kept in the client facts for Level 2 work to come but not shown, so the page keeps one summary line as specified.

## P-08 Row highlight lasts 1 second
- **Choice:** the prompt asks for about 1 second; the motion skill's tokens stop at 300 ms. Kept at 1,000 ms as a documented optical exception: opacity only, ease-in, off with reduced motion.

## P-09 Chart color
- **Choice:** the line uses the neutral muted text color, as the prompt asks for a neutral color that is not a status color. One series, so no legend (dataviz rule).

## P-10 Level 1 verify journey updated for the new client page
- `clients-row` checked Level 1's minimal client page (its facts list), which Level 2 replaces. It now checks the Client Profile: name, labels and a View failures link filtered to client and service. The check is as strict as before, on the new page.

## P-11 Weekly chart proven by tests, not by a screenshot
- The weekly switch (over 90 days) is covered by unit tests. A real weekly screenshot would need two more large fixtures (a range over 90 days for both queries); the 90-day screenshot shows the daily chart at the limit.

## P-12 Review findings kept as they are
- **"SDK" / "API" labels:** the prompt names these two words for the header labels, so they replace Level 1's "SDK + API" / "API only" on this page.
- **"Our side" / "User side":** the prompt asks for these labels; they come from the Failures categories, which define who can fix a failure (P-05).
- **First transaction:** returned in the client facts as the prompt's output lists, not shown (P-07).
- **Own counting loop in `profile.ts`:** the Failures `aggregate` has no success counts per client and day, nor other-client counts per service; the shared parts (signature classification, success definition, signals, thresholds) are imported.
- **Verify journeys wait briefly for motion** (cards and digits) before screenshots; checks wait for locators and URLs.
- `lib/failures/compute.ts` was already over 300 lines before this work; the shared classifier moved out to `signature-classifier.ts`.

## P-13 Service display names (owner: yes, 2026-12-16)
- **Source:** no display names exist in BigQuery (`contracts_v3.service_name` holds the same identifiers) or in the docs. The Journey page already had a reviewed list (`SERVICE_LABELS`, "names say what the service does, not more"). It moved to `config/services.ts` and every page uses it: Journey as before, the Clients Portfolio Services column, and the Client Profile table, cards and peer sentences ("Success rate for Face match dropped ...").
- **Not listed:** a service missing from the list shows its stored name with spaces (the existing rule), for example "egy car license ocr". Add names to `config/services.ts` to change that.
- **Kept as stored:** links, URL filters (`/failures?service=`) and row IDs use `service_name`, so the Failures filter still matches.
- **Not changed yet:** Service health and Failures still show the stored names; they can use the same list in a follow-up.
- **Owner answer on Nawy and Valify:** keep them separate (Level 1 C-02 unchanged).

## P-14 Service usage labels (owner, 2026-12-16)
- **Evidence (BigQuery, production, all time, 2026-12-16):** of the services without a display name, eight never passed 500 calls in a month (for example `egy_car_license_ocr`: 174 calls, best month 76). `aml_general_inquiry` had 424,124 calls (best month 39,816 in Aug 2023) and none since 12 Dec 2024. `id_cropper` is new (first call 7 Dec 2026, 1,425 calls in its first week).
- **Choice:** `config/services.ts` marks "Not adopted" (never 1,000 calls in a month, older than 90 days) and "No longer used" (a month of 10,000 calls or more, none in the last 90 days). Shown on every page that names services: a small neutral label in the Client Profile table, "(not adopted)" in text elsewhere (Clients Portfolio, Service health, Failures). New services are not marked.
- **Services with names that dropped a lot but are still used:** `cropper` (best month 88,816 in Aug 2023, about 6,000 a month now), `transliteration` (73,771 in May 2023, about 4,700 a month now), `ocr_conf` (171,606 in Sep 2023, about 57,000 a month now). Not labelled: they are still in use.
- **Also:** Service health and Failures now show the shared display names too.
- **Re-check:** the labels are a dated snapshot; update the list when usage changes.

## P-15 Refresh proven to query BigQuery (owner, 2026-12-16)
- `runQuery` logs one line per real call ("BigQuery query <id>: N rows in X ms"); cache hits never reach it, so the Vercel logs show every real BigQuery call.
- Verify journeys `refresh-clients` and `refresh-profile` count those lines: a normal visit adds none (12-hour cache); "Refresh now" adds 2 (Clients Portfolio) and 4 (Client Profile: clients, SDK use, Failures base, lifetime); a browser reload adds the same.
