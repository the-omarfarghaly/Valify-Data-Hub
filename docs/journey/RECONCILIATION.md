# Journey: reconciliation against the spec

Source of truth: `docs/Journey_Data_Spec.md`. Window: sessions created 2026-11-02 to 2026-12-01 (UTC), production. Tolerance: 0.5% (prompt section 4.3).

Our numbers come from `data/journey/reconciliation-2026-11-29.json`, which the snapshot script writes from the same query results it uses for the snapshot. Bundles are shown by their masked key; the spec letter was matched by its numbers.

## Result

| Check | Spec | Snapshot | Difference | Within 0.5% |
|---|---|---|---|---|
| Started sessions (3.2) | 1,529,219 | 1,529,219 | 0 | Yes |
| Not started (3.3) | 485,187 | 488,743 | +3,556 (+0.73%) | **No** (see below) |
| Not started, Client A (3.3) | 385,393 | 385,393 | 0 | Yes |
| Client A (`b01`): order, sessions with calls, follow fully (5.1) | doc. verification > liveness > face; 357,266; 46.5% | same; 357,266; 46.5% | 0 | Yes |
| **Client G (`b07`)**: order (5.1) | `ocr_conf > liveness_detection > facial_recognition` | same | | Yes |
| Client G: sessions with calls | 36,488 | 36,488 | 0 | Yes |
| Client G: follow it fully | 42.7% | 42.7% | 0 | Yes |
| Client L (`b25`) | 2,122; 86.7% | 2,122; 86.7% | 0 | Yes |
| Client M (`b26`) | 1,985; 56.9% | 1,985; 56.9% | 0 | Yes |
| Client N (`b32`) | 704; 57.2% | 704; 57.2% | 0 | Yes |
| Client O (`b22`) | 3,615; 38.9% | 3,615; 38.9% | 0 | Yes |

### T1 (spec 6.1), stopped after OCR

| Row | Client G spec | Client G snapshot | Client H spec | Client H snapshot |
|---|---|---|---|---|
| Stopped after OCR | 6,936 | 6,936 | 2,220 | 2,220 |
| of which complete-success | 3,116 | 3,116 | 1,977 | 1,977 |
| of which OCR never succeeded | 215 | 215 | 40 | 40 |
| With SDK logs | 2,399 | 2,400 (+1) | 1,238 | 1,239 (+1) |
| Overlap | 34 | 34 | 0 | 0 |
| 0 to 60 s | 566 | 566 | 961 | 961 |
| 1 to 10 min | 1,053 | 1,053 | 154 | 154 |
| 10 to 60 min | 117 | 117 | 14 | 14 |
| 1 to 24 h | 112 | 112 | 5 | 5 |
| 1 to 7 days | 54 | 54 | 6 | 6 |
| None within 7 days | 463 | 464 (+1) | 98 | 99 (+1) |
| Next within 10 min starts with OCR | 1,619 | 1,619 | 122 | 122 |
| Next within 10 min starts with another service | 0 | 0 | 993 | 993 |

Client H is bundle `b18`. The one extra session with SDK logs per client (0.04% and 0.08%) falls in "None within 7 days". All T1 rows are within 0.5%.

## The not-started difference (+0.73%), not explained

Started sessions match exactly, so every one of the 3,556 extra sessions has no call. What was checked:

- **Client A** holds 385,393 of the not-started sessions in both counts, so the difference is elsewhere, spread across smaller bundles.
- **Duplicates** cannot explain it. The snapshot keeps one row per session (spec 3.1). The spec's Q1 does not remove duplicates, which would make its count higher, not lower.
- **Environment and window** are the same (production; `SUBSTR(time, 1, 10)` between 2026-11-02 and 2026-12-01).
- **The call window** differs (Q1 reads calls from 2026-11-02; the snapshot reads from 2026-09-06). A call cannot come before its session, so this cannot add no-call sessions.

Not confirmed: whether session rows with no call were added to `public_bundlesession` after the spec ran. The table has no load timestamp to test this. **Human check:** run spec Q1 again and compare its total (spec: 2,014,406; snapshot: 2,017,962). If Q1 now returns 488,743, the gap is new data, not a rule difference.

The page labels not-started sessions "Cause not confirmed" (D-05 of the spec, D-01 here), so this difference does not change any label or status.
