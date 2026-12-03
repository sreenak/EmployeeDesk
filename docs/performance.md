# Performance notes

## Seeding 10,000 employees

The brief says engineers run the seed regularly, so it has to be fast,
repeatable and safe to re-run.

**Approach** (`api/app/services/seeding/`)

* `EmployeeGenerator` builds rows in plain Ruby, deterministic from a fixed
  random seed (same 10,000 people for everyone, every time).
* `Loader` streams them into Postgres with a single `COPY … FROM STDIN`,
  inside one transaction after `TRUNCATE … RESTART IDENTITY`, then runs
  `ANALYZE` so the planner has fresh statistics for the insight queries.
  Re-running replaces the data instead of duplicating it, and a failure
  leaves the previous data intact.

**Measured** with `bin/rails employeedesk:seed_benchmark` (2 vCPU container,
Postgres 16 on the same host):

| Strategy | 10,000 employees |
|---|---|
| Generate rows only (no database) | 0.13 s |
| `Employee.create!` per row (1,000 rows timed, extrapolated) | ~46 s |
| `insert_all`, batches of 1,000 | 1.42 s |
| **`COPY` (what `db:seed` uses)** | **~0.5 s** |

Three consecutive `bin/rails db:seed` runs: 0.52 s, 0.46 s, 0.48 s.

Why not `create!`: each row runs validations, a uniqueness query for the
email and its own INSERT — ~90× slower. Seeded rows are checked against the
same model validations in `employee_generator_test.rb` instead, so speed
does not cost correctness.

Scaling: `SEED_COUNT=100000 bin/rails db:seed` uses the same streaming path
(rows are never all held in memory).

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

### After

| Endpoint | Uncached | Cached | Browser revalidation (304) | JSON → gzip |
|---|---|---|---|---|
| Overview | 36.2 ms | 3.1 ms | 2.3 ms | 3.0 → 1.0 KB |
| Country + job title | 11.4 ms | 3.3 ms | 2.4 ms | 4.4 → 1.1 KB |
| Compare role | 4.7 ms | 3.0 ms | 2.6 ms | 2.5 → 0.8 KB |
| Pay review | **15.0 ms** (was 33.6) | 3.3 ms | 1.8 ms | 6.4 → 1.3 KB |
| Employees, page 1 | 10.2 ms | — | 2.3 ms | 9.7 → 1.4 KB |
| Employees, search "kim" | **10.7 ms** (was 33.4) | — | 2.4 ms | 9.6 → 1.3 KB |
| Employees, filter + sort, page 10 | 11.6 ms | — | 1.8 ms | 9.8 → 1.2 KB |
| Employee detail | 4.5 ms | — | 4.0 ms | 0.6 → 0.4 KB |
| Meta | 10.1 ms | 2.7 ms | 2.1 ms | 1.8 → 0.6 KB |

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
