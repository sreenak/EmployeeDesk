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
