# EmployeeDesk — salary management for HR

A minimal, usable salary portal for the **HR manager of a 10,000-person
organisation**: keep employee records right, answer pay questions with
numbers they can defend, spot people paid far from their peers, and see what
someone will actually be paid once allowances, bonus and unpaid leave are
counted.

![Overview](docs/screenshots/overview.png)

**Stack:** Ruby on Rails 8 (JSON API) · PostgreSQL 16 · Next.js 16 (App Router, TypeScript) ·
React Aria Components · TanStack Query · Observable Plot · Docker

## Demo video

[![Watch the 3:29 walkthrough](docs/demo/poster.png)](docs/demo/employeedesk-demo.mp4)

**[▶ Watch the walkthrough (3 min 29 s, MP4)](docs/demo/employeedesk-demo.mp4)**: the at-a-glance
overview, countries, the average salary for a job title, search and filters, adding an employee (with
validation, a manager and their pay), their profile, editing a salary, their manager's pay, leave and
attendance, pay review, comparing roles and deleting. It is recorded from the running
app by [`scripts/record_demo.py`](scripts/record_demo.py), so it can be re-recorded after any change.

## What it does

| Requirement | Where |
|---|---|
| Add, view, update, delete employees via UI | **Employees**: search, filter, sort, paginate; add/edit in a dialog; profile page; delete with confirmation |
| Full name, job title, country, salary + more | Plus employee code, work email, department, employment type, **work mode**, **reporting manager**, **allowances**, **bonus target** and hire date. Currency comes from the country |
| Pay, leave and attendance | Each profile shows **total target pay** (base + allowances + bonus), last month's **unpaid-leave deduction** and amount payable before tax, **paid leave left** this year, attendance rate, and days off each month. Attendance is seeded monthly for 12 months |
| Reporting lines | Manager and direct reports on every profile; "reports to" is searched on the server as you type; loops are rejected |
| Min / max / average salary in a country | **Countries**, each **country** page (stat tiles), and the **Overview** table |
| Average salary for a job title in a country | **Country** page → *Average salary for a job title* |
| Other useful metrics | **At-a-glance overview**: headcount, payroll, total target pay, median salary, attendance trend with pay lost to unpaid leave, work modes, people furthest below peers. Plus median and quartiles, salary distribution, pay bands per role and department, payroll, headcount by country and department, **compare roles** across countries in USD, **compa-ratio** and percentile per employee, **pay review** of people paid ≥20% below/above peers |
| HR portal, signed-in user | **HR sign-in** at `/login` (email + password). Every API route needs a bearer token from `POST /api/session`; tokens are stored only as SHA-256 digests, expire after 12 hours and are revoked on sign-out; sign-in is rate-limited to 10 tries per 3 minutes per IP. The top bar shows the signed-in HR user with a sign-out button, and the overview greets them |
| Seed 10,000 employees fast | `bin/rails db:seed`: Postgres `COPY`, deterministic, idempotent. **~1.9 s** for 10,000 employees with reporting lines and 103,000 attendance months (employees alone: ~0.5 s) |

| Countries | Country insights |
|---|---|
| ![Countries](docs/screenshots/countries.png) | ![Country](docs/screenshots/country.png) |

| Employees | Employee profile: pay, leave, attendance, reporting line |
|---|---|
| ![Employees](docs/screenshots/employees.png) | ![Employee](docs/screenshots/employee.png) |

| Pay review | Compare roles |
|---|---|
| ![Pay review](docs/screenshots/pay-review.png) | ![Compare roles](docs/screenshots/roles.png) |

## Performance

Measured on 10,000 employees ([full numbers and method](docs/performance.md)):

| | |
|---|---|
| Seed 10,000 employees + 103,000 attendance months | **~1.9 s** (`COPY`, lean CSV encoder; was 4.6 s). `insert_all` 1.7 s and `create!` ~57 s for employees alone |
| Insight endpoints, uncached | 5–15 ms, one SQL aggregate each; per-role percentiles are index-only scans. The overview is 85 ms (12-month attendance trend over 103,000 rows, tuned from 97 to 39 ms) |
| Insight endpoints, cached | **3–5 ms**: cache keyed on a data version bumped in every write transaction, so never stale |
| Repeat request from the browser | **~2 ms** `304 Not Modified` via ETags |
| Search | 33 ms → **11 ms** (trigram indexes; employee codes are exact index lookups) |
| Pay review | 34 ms → **15 ms** (one query, peer medians computed once) |
| Payload size | gzip, 3–7× smaller |

## Run it

### Docker (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000** and sign in as **`ananya.rao@employeedesk.example`** / **`employeedesk-demo`**
(set `HR_DEMO_PASSWORD` to change it). The API (http://localhost:3001) creates the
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

Seeding also creates the HR sign-in above (`HR_DEMO_PASSWORD` sets its password the first time; an existing
account is never reset).

Database settings default to `postgres` / `postgres` on `localhost:5432`;
override with `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`.

### Useful commands

```bash
cd api
bin/rails db:seed                          # 10,000 employees + a year of attendance, ~2 s, replaces existing
SEED_COUNT=50000 bin/rails db:seed         # any size
bin/rails employeedesk:seed_benchmark      # compare create! / insert_all / COPY
bin/rails employeedesk:benchmark_api       # time every endpoint: uncached, cached, 304
```

Names are combinations of `api/db/seeds/data/first_names.txt` and
`last_names.txt`.

## Tests

```bash
cd api && bin/rails test     # 107 tests: models, API, HR sign-in, insights (hand-checked numbers), payroll, caching, seeding
cd web && npm test           # 53 tests: formatting, chart geometry, components, profile sections, form + schema, API client, session, sign-in
```

CI runs both, plus a type check, a production build and a timed seed
(`.github/workflows/ci.yml`).

## Deploy

`render.yaml` is a Render Blueprint (Postgres + API + UI on the free plan):
Render → **New → Blueprint** → this repository. Free services sleep after 15
minutes idle; the first request wakes them in about a minute.

## API

Every route below except `POST /api/session` needs `Authorization: Bearer <token>`; without it the API answers `401`.

| Method | Path | |
|---|---|---|
| POST | `/api/session` `{ email, password }` | Sign in: `201` with `{ token, expires_at, user }`, `401` for a wrong email or password, `429` when rate-limited |
| GET / DELETE | `/api/session` | The signed-in HR user / sign out (revokes the token) |
| GET | `/api/employees?q=&country=&job_title=&department=&work_mode=&manager_id=&sort=&direction=&page=&per_page=` | Paginated list |
| GET | `/api/employees/:id` | Employee, manager, direct reports, pay position (peer band, compa-ratio, percentile), target pay, 12 months of attendance with loss of pay, leave balance |
| POST / PATCH / DELETE | `/api/employees(/:id)` | Create / update / delete; `422` with field errors |
| GET | `/api/meta` | Countries (currency, headcount), job titles, departments |
| GET | `/api/insights/overview` | Org totals, per-country stats (local + USD), departments, target compensation, work modes and managers, 12-month attendance trend |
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
