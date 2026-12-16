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
