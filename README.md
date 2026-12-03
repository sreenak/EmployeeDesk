# EmployeeDesk — salary management for HR

A minimal, usable salary tool for the **HR manager of a 10,000-person
organisation**: keep employee records right, answer pay questions with
numbers they can defend, and spot people paid far from their peers.

![Overview](docs/screenshots/overview.png)

**Stack:** Ruby on Rails 8 (JSON API) · PostgreSQL 16 · Next.js 16 (App Router, TypeScript) ·
React Aria Components · TanStack Query · Observable Plot · Docker

## Demo video

[![Watch the 2:47 walkthrough](docs/demo/poster.png)](docs/demo/employeedesk-demo.mp4)

**[▶ Watch the walkthrough (2 min 47 s, MP4)](docs/demo/employeedesk-demo.mp4)**: overview, countries,
the average salary for a job title, search and filters, adding an employee (with validation), their pay
position, editing a salary, pay review, comparing roles and deleting. It is recorded from the running
app by [`scripts/record_demo.py`](scripts/record_demo.py), so it can be re-recorded after any change.

## What it does

| Requirement | Where |
|---|---|
| Add, view, update, delete employees via UI | **Employees**: search, filter, sort, paginate; add/edit in a dialog; profile page; delete with confirmation |
| Full name, job title, country, salary + more | Plus employee code, work email, department, employment type, hire date. Currency comes from the country |
| Min / max / average salary in a country | **Countries**, each **country** page (stat tiles), and the **Overview** table |
| Average salary for a job title in a country | **Country** page → *Average salary for a job title* |
| Other useful metrics | Median and quartiles, salary distribution, pay bands per role and department, payroll, headcount by country and department, **compare roles** across countries in USD, **compa-ratio** and percentile per employee, **pay review** of people paid ≥20% below/above peers |
| HR portal, signed-in user | No login form (auth is out of scope); the portal shows the signed-in HR manager in the sidebar and greets them on the overview. Set `NEXT_PUBLIC_HR_NAME`, `_TITLE`, `_TEAM`, `_EMAIL` at build time to change it |
| Seed 10,000 employees fast | `bin/rails db:seed`: Postgres `COPY`, deterministic, idempotent, **~0.5 s** |

| Countries | Country insights |
|---|---|
| ![Countries](docs/screenshots/countries.png) | ![Country](docs/screenshots/country.png) |

| Employees | Employee profile and pay position |
|---|---|
| ![Employees](docs/screenshots/employees.png) | ![Employee](docs/screenshots/employee.png) |

| Pay review | Compare roles |
|---|---|
| ![Pay review](docs/screenshots/pay-review.png) | ![Compare roles](docs/screenshots/roles.png) |

## Performance

Measured on 10,000 employees ([full numbers and method](docs/performance.md)):

| | |
|---|---|
| Seed 10,000 employees | **~0.5 s** (`COPY`; `insert_all` 1.4 s; `create!` per row ~46 s) |
| Insight endpoints, uncached | 5–36 ms, one SQL aggregate each; per-role percentiles are index-only scans |
| Insight endpoints, cached | **~3 ms**: cache keyed on a data version bumped in every write transaction, so never stale |
| Repeat request from the browser | **~2 ms** `304 Not Modified` via ETags |
| Search | 33 ms → **11 ms** (trigram indexes; employee codes are exact index lookups) |
| Pay review | 34 ms → **15 ms** (one query, peer medians computed once) |
| Payload size | gzip, 3–7× smaller |

## Run it

### Docker (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000**. The API (http://localhost:3001) creates the
database and seeds 10,000 employees on first start, and keeps your edits on
later starts. `docker compose down -v` removes everything.

### Locally

Requires Ruby 3.2+, Node 20.9+, PostgreSQL 14+.

```bash
# API — http://localhost:3001
cd api
bundle install
bin/rails db:prepare        # creates, migrates and seeds 10,000 employees
bin/rails server -p 3001

# UI — http://localhost:3000 (proxies /api to :3001)
cd web
npm install
npm run dev
```

Database settings default to `postgres` / `postgres` on `localhost:5432`;
override with `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`.

### Useful commands

```bash
cd api
bin/rails db:seed                          # 10,000 employees, ~0.5 s, replaces existing
SEED_COUNT=50000 bin/rails db:seed         # any size
bin/rails employeedesk:seed_benchmark      # compare create! / insert_all / COPY
bin/rails employeedesk:benchmark_api       # time every endpoint: uncached, cached, 304
```

Names are combinations of `api/db/seeds/data/first_names.txt` and
`last_names.txt`.

## Tests

```bash
cd api && bin/rails test     # 62 tests: models, API, insights (hand-checked numbers), caching, seeding
cd web && npm test           # 36 tests: formatting, chart geometry, components, form + schema, API client, session
```

CI runs both, plus a type check, a production build and a timed seed
(`.github/workflows/ci.yml`).

## Deploy

`render.yaml` is a Render Blueprint (Postgres + API + UI on the free plan):
Render → **New → Blueprint** → this repository. Free services sleep after 15
minutes idle; the first request wakes them in about a minute.

## API

| Method | Path | |
|---|---|---|
| GET | `/api/employees?q=&country=&job_title=&department=&sort=&direction=&page=&per_page=` | Paginated list |
| GET | `/api/employees/:id` | Employee + pay position (peer band, compa-ratio, percentile) |
| POST / PATCH / DELETE | `/api/employees(/:id)` | Create / update / delete; `422` with field errors |
| GET | `/api/meta` | Countries (currency, headcount), job titles, departments |
| GET | `/api/insights/overview` | Org totals, per-country stats (local + USD), departments |
| GET | `/api/insights/countries/:code?job_title=` | Country stats, title average, bands, distribution |
| GET | `/api/insights/roles?job_title=` | One role across countries |
| GET | `/api/insights/pay_review?country=&direction=below\|above&limit=` | People far from their peer median |

Every read endpoint returns an `ETag` and answers `304` when nothing has changed.

## Thinking and approach

* [`docs/plan.md`](docs/plan.md): product framing and key decisions
* [`docs/architecture.md`](docs/architecture.md): diagrams, layers, data model
* [`docs/performance.md`](docs/performance.md): seeding and API benchmarks, before and after
* [`docs/trade-offs.md`](docs/trade-offs.md): what was traded and what's next
* [`docs/ai-usage.md`](docs/ai-usage.md): how AI was used and what verification caught
* [`docs/demo-script.md`](docs/demo-script.md): talking points for a live demo
