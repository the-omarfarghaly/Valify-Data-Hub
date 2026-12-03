# Journey page: decision log

Decisions taken while building, without asking. Each one says how to reverse it and what a human should check.
Pre-made decisions D-01 to D-08 come from the build prompt; they are recorded here with the evidence found.

---

## D-00 Base branch

- **Question:** Which branch does the Journey work start from? There is no `main`.
- **Options:** `claude/zen-curie-ygc18s` (Failures merged, no spec); `claude/cool-brown-i9tdzj` (adds the iteration 2 handover, no spec); `claude/upbeat-darwin-uual8y` (Journey spec, handover section 12, Failures page).
- **Evidence:** `git log` and `git ls-tree` on 2026-12-03. Only `upbeat-darwin` holds `docs/Journey_Data_Spec.md`. Both `upbeat-darwin` and `cool-brown` sit on `4744f44` (Failures merged). `cool-brown` adds one commit (`83b1eca`, handover only).
- **Choice:** base on `claude/upbeat-darwin-uual8y` and merge `claude/cool-brown-i9tdzj` so the iteration 2 handover is included. One conflict in the handover history table, resolved by keeping both sets of rows. Work branch: `claude/inspiring-hamilton-5bach1` (the session branch, as instructed by the owner for this scheduled run).
- **Reverse:** rebase the Journey commits onto another branch; nothing else depends on the merge.
- **Human check:** confirm which branch is the integration branch for the pull request.
