# How AI was used

The brief asks for AI-assisted development with high standards maintained.
This project was built with the help of an AI coding assistant (Claude),
working in a sandbox with a real PostgreSQL database and a browser. This
note records how it was directed and what was verified rather than trusted.

## Working method

1. **Frame the product before code.** First commit is `docs/plan.md`: the
   persona's three jobs, requirement-by-requirement mapping, key decisions.
2. **Thin vertical slices, each committed with tests:** schema + CRUD →
   seeding → insights → UI foundations → pages → deployment.
3. **Run everything.** Every slice was executed against Postgres, every page
   was opened in a headless browser and screenshotted, and the full
   add → edit → delete flow was driven through the real UI. The demo video
   is recorded the same way (`scripts/record_demo.py`).
4. **Measure before optimising.** A benchmark task recorded a baseline;
   `EXPLAIN ANALYZE` pointed at the causes; each change was re-measured.
5. **Check new framework versions against their own docs.** Next.js 16 and
   React Aria Components are newer than the assistant's training data, so
   their bundled docs/type definitions were read before use (e.g. route
   `params` are now a Promise; `Select` uses `value`/`onChange`).

## Representative prompts / instructions

* "Read the brief. Propose the product framing for an HR manager persona and
  the key data decisions before writing code."
* "Model salary so cross-country comparisons are honest — don't average
  rupees and dollars."
* "The seed script runs regularly: make it fast, deterministic and safe to
  re-run. Measure the alternatives and record the numbers."
* "Write insight tests on a dataset small enough that every expected number
  can be computed by hand."
* "Design the UI around what is specific to pay data, not a generic
  dashboard kit. One signature visual, everything else quiet."
* "Add attendance, leave and reporting lines only as far as they affect pay:
  monthly attendance, leave balance, loss of pay for unpaid leave, the
  manager. No leave requests or timesheets."
* "The dashboard should answer the HR manager at a glance: one colour per
  measure, values labelled, hover for detail, run the palette validator for
  any categorical colours."

## What verification caught

| Issue | How it was caught |
|---|---|
| Country reference rows inserted by a migration were missing in test and fresh databases (schema loads carry no data) | Model tests failed → moved to `Country::REFERENCE`, used by seeds and fixtures |
| `ROUND(double precision, int)` doesn't exist in Postgres (`PERCENTILE_CONT` returns a float) | Pay review query test |
| First seed flagged 18% of employees in the pay review — not a usable list | Running insights on the 10k dataset; generator spread tuned to 3.6% |
| Country page's "average for a job title" was empty until a click | Screenshot review → defaults to the most common role |
| Pay review rendered 100 rows at once | Screenshot review → 25 + "Show more" |
| Sentences read "in United States" | Screenshot review → `countryInSentence` |
| Search scanned the whole table twice; pay review computed peer medians twice | `EXPLAIN ANALYZE` after the baseline benchmark |
| A cache key of row count + latest `updated_at` repeats after deletes | Model test → explicit `data_versions` counter bumped in the write transaction |
| `32.megabytes` in an environment file fails before ActiveSupport loads | Booting the app |
| Pay-band axis labels overlapped in the narrow profile column | Screenshot review → fewer ticks in narrow containers |
| Demo video caption lagged a step behind the screen | Reviewing frames extracted from the recording |
| Adding attendance slowed seeding from 0.5 s to 4.6 s | Timing each seed stage → `CSV.generate_line` (1.5 s) and per-day coin flips (0.8 s) replaced; ~1.9 s for 113,000 rows |
| One team head managed 45 team leads | Generator test "nobody has more than eight direct reports" → seniority tree |
| A contractor managed eight employees | Screenshot review of a profile → contractors rank last, plus a test |
| `numericality: { in: 0..100 }` is silently ignored on older Rails, so a 101% bonus was accepted | Model test → explicit bounds |
| The overview's attendance trend took 97 ms | `EXPLAIN ANALYZE` → join only rows with unpaid leave, float maths: 39 ms |
| Seeded attendance rose every month because people ran out of leave by autumn | Looking at the trend chart → leave spread over the year with seasonal peaks |
| The manager picker never opened while the search was still loading | Recording the demo → it opens as soon as two characters are typed |

## Where judgement stayed human

Local vs USD salaries, medians alongside averages, compa-ratio thresholds
(0.8 / 1.2) and minimum peer group (5), hard delete, how far to go into
attendance and leave (pay-relevant only), the loss-of-pay rule, and what was
left out of scope are product decisions recorded in `docs/plan.md` and
`docs/trade-offs.md` for discussion.
