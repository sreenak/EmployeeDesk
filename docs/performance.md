# Performance notes

## Seeding 10,000 employees and a year of attendance

The brief says engineers run the seed regularly, so it has to be fast,
repeatable and safe to re-run.

**Approach** (`api/app/services/seeding/`)

* `EmployeeGenerator` builds rows in plain Ruby, deterministic from a fixed
  random seed (same 10,000 people for everyone, every time), including
  reporting lines, work mode, allowances and bonus targets.
* `AttendanceGenerator` adds 12 months of attendance per person (~103,000
  rows) from a separate random stream, so adding it didn't change the
  employees.
* `Loader` streams each table into Postgres with one `COPY … FROM STDIN`,
  inside one transaction after `TRUNCATE … RESTART IDENTITY`, then runs
  `ANALYZE` so the planner has fresh statistics for the insight queries.
  Re-running replaces the data instead of duplicating it, and a failure
  leaves the previous data intact.

**Measured** with `bin/rails employeedesk:seed_benchmark` (2 vCPU container,
Postgres 16 on the same host):

| Strategy | 10,000 employees |
|---|---|
| Generate employee rows only (no database) | 0.21 s |
| `Employee.create!` per row (1,000 rows timed, extrapolated) | ~57 s |
| `insert_all`, batches of 1,000 (employees only) | 1.70 s |
| **`COPY` (what `db:seed` uses): employees, reporting lines and 103,000 attendance months** | **~1.9 s** |

Before attendance was added, `COPY` loaded the employees alone in ~0.5 s.

**What adding attendance cost, and how it was won back.** The first version
took 4.6 s. Profiling the stages showed `CSV.generate_line` alone took 1.5 s
(~13 µs a row) and drawing leave one coin-flip per working day took 0.8 s.
A minimal CSV encoder (quotes only when needed; tested) and Poisson sampling
(one random number per draw) brought it to ~1.9 s; the rest is Postgres
checking constraints and maintaining indexes on 113,000 rows.

**Reporting lines inside one `COPY`.** Managers can appear later in the file
than their reports. Ids are written explicitly and the self-referencing
foreign key is checked at the end of the statement, then the id sequence is
moved past the copied ids (a test checks the next insert gets a fresh id).

Why not `create!`: each row runs validations, a uniqueness query for the
email and its own INSERT — ~90× slower. Seeded rows are checked against the
same model validations in `employee_generator_test.rb` instead, so speed
does not cost correctness.

Scaling: `SEED_COUNT=100000 bin/rails db:seed` uses the same path. Employee
rows are held in memory while reporting lines are assigned (~5 MB per 10,000
people); attendance rows are streamed straight into `COPY`.

## API and query performance

Measured with `bin/rails employeedesk:benchmark_api` (production mode,
in-process, 10,000 employees, median of 30 requests; same container as above).

### Baseline (before tuning)

| Endpoint | p50 |
|---|---|
| Overview | 29.2 ms |
| Country + job title | 11.7 ms |
| Compare role | 5.1 ms |
| Pay review | 33.6 ms |
| Employees, page 1 | 8.3 ms |
| Employees, search "kim" | 33.4 ms |
| Employees, filter + sort, page 10 | 7.8 ms |
| Employee detail | 3.7 ms |
| Meta | 9.1 ms |

`EXPLAIN ANALYZE` showed two causes: search ran a full table scan twice (rows
and count) because `OR employee_code ILIKE …` had no trigram index; and the
pay review built every peer-group median twice (list and totals).

### After (current, with attendance, reporting lines and pay statements)

| Endpoint | Uncached | Cached | Browser revalidation (304) | JSON → gzip |
|---|---|---|---|---|
| Overview | 85 ms (see below) | 5.2 ms | 3.3 ms | 6.2 → 1.8 KB |
| Country + job title | 14.6 ms | 4.5 ms | 3.6 ms | 4.4 → 1.1 KB |
| Compare role | 5.2 ms | 3.3 ms | 2.3 ms | 2.5 → 0.8 KB |
| Pay review | **15.0 ms** (was 33.6) | 3.8 ms | 2.6 ms | 6.4 → 1.3 KB |
| Employees, page 1 | 17.2 ms | — | 2.8 ms | 11.8 → 1.7 KB |
| Employees, search | **11.4 ms** (was 33.4) | — | 4.0 ms | 11.7 → 1.7 KB |
| Employees, filter + sort, page 10 | 12.7 ms | — | 2.9 ms | 11.8 → 1.4 KB |
| Employee detail (+ manager, reports, pay statement) | 14.2 ms | — | 6.4 ms | 3.1 → 0.8 KB |
| Meta | 11.0 ms | 3.3 ms | 2.5 ms | 1.8 → 0.6 KB |

**The overview's uncached cost.** It now also returns target compensation,
workforce shape and a 12-month attendance trend over ~103,000 rows. The
trend query first took 97 ms: it joined every attendance row to salaries and
did numeric division on all of them. Totals now come from the attendance
table alone, and only the ~15% of rows with unpaid leave are joined to
salaries, in `float8`: **39 ms**. The remaining ~45 ms is six small
aggregates. This cost is paid once per data change; every other request is
served from the version-keyed cache in ~5 ms or revalidated in ~3 ms. If it
mattered, the trend could be cached on its own key so salary edits don't
recompute it.

What changed:

1. **Search** — a term that looks like an employee code (`EMP-000123`,
   `emp123`, `123`) is an exact index lookup (0.03 ms); names and emails use
   the trigram indexes without the code column in the `OR`. For very short,
   common terms ("kim", ~300 matches) Postgres rightly prefers a sequential
   scan at this table size (4.6 ms).
2. **Pay review in one query** — peer medians computed once; window counts
   return the below/above totals alongside the page.
3. **Covering indexes** `(country_code, job_title, salary)` and
   `(job_title, country_code, salary)` replace the two-column ones: per-role
   percentiles are now index-only scans (~0.15 ms).
4. **Version-keyed caching.** A `data_versions` row is bumped in the same
   transaction as every employee write (and by the seed loader). Insight
   payloads are cached under that version, so they can never be stale and
   need no manual expiry. Count + `max(updated_at)` was tried first and
   rejected: a test showed it repeats after deletes.
5. **HTTP revalidation** — every read endpoint sends an ETag derived from the
   data version; a browser that already has the data gets `304 Not Modified`
   after one primary-key lookup.
6. **gzip** (`Rack::Deflater`) — responses shrink 3–7×.

Trade-off: an uncached request pays ~1–2 ms extra for the version lookup and
ETag, in exchange for cached and revalidated requests at 2–3 ms. The cache is
per process (memory store); with several app servers it should move to a
shared store (Solid Cache or Redis) — a one-line config change.

## Queries

* Every insight is a single aggregate SQL query (`PERCENTILE_CONT`,
  `width_bucket`, `GROUP BY`) — no rows are loaded into Ruby.
* Indexes on `(country_code, job_title)` and `(job_title, country_code)`
  cover the country view, the "job title in country" average, the role
  comparison and the peer groups for compa-ratio.
* "Contains" search on name / email uses trigram GIN indexes (`pg_trgm`),
  so `ILIKE '%term%'` doesn't scan the table as it grows.
* The employee list is offset-paginated (25–100 rows); keyset pagination is
  the next step if the table grows by orders of magnitude.
