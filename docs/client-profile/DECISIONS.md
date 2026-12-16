# Client Profile: decisions

Level 1's decisions (`docs/clients-portfolio/DECISIONS.md`) still apply unless changed here.

## P-01 Branch and base
- Level 1's pull request (#5) is not merged, so `feature/client-profile` starts from `feature/clients-portfolio` and its pull request targets that branch.

## P-02 "Today" pin for every page in development
- **Why:** pages opened from the client page (Failures) compute their own default range from today. During verification after Cairo midnight they asked for a different range than the saved fixtures.
- **Choice:** `PP_TODAY` moves into the shared `todayCairo` (ignored in production builds, tested). Level 1's Clients-only `clientsToday` is removed, so there is one pin.
