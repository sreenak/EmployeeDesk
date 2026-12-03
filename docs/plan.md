# EmployeeDesk — plan and product framing

## The user and the job

**Persona:** HR Manager of a 10,000-person organisation spread across
several countries.

What they actually come to the tool for:

1. **Keep the employee record right.** Add a hire, fix a title, record a pay
   change, remove a leaver. Fast to find one person among 10,000.
2. **Answer pay questions with numbers they can defend.**
   "What do we pay in India?" "What does a Senior Software Engineer earn in
   Germany?" "Is this offer in line with the team?"
3. **Spot pay problems before they become retention or fairness problems.**
   Who is paid far below peers doing the same job in the same country?
4. **Check what someone will actually be paid.** Total target pay (base,
   allowances, bonus), how much paid leave is left, and what unpaid leave
   takes off this month's pay.

Everything in the product maps to one of these jobs. Attendance and leave
are included only as far as they affect pay; leave requests and approvals
belong in a separate HR system (see "Scope decision" below).

## Scope

| Requirement | How it is met |
|---|---|
| Add / view / update / delete employees via UI | Employees page: searchable, filterable, sortable table with server-side pagination; add/edit form in a dialog; detail page; delete with confirmation |
| Full name, job title, country, salary + other meaningful data | Plus employee code, work email, department, employment type, work mode, reporting manager, allowances, bonus target and hire date. Currency comes from the country. Monthly attendance (paid, sick, unpaid leave) per employee |
| Min / max / average salary in a country | Country page, first thing on screen |
| Average salary for a job title in a country | Country page: pick a job title, see its average (and its pay band) |
| Other meaningful metrics | Median and quartiles (averages hide skew), salary distribution, pay bands per role, headcount and payroll by country, role comparison across countries in USD, **compa-ratio** per employee and a **pay review** list of people paid far below or above peers; total target pay; attendance trend and pay lost to unpaid leave; leave balance, loss of pay and payable amount per employee; reporting lines and team sizes |
| Seed 10,000 employees from first/last name files, performance matters | Deterministic generator + Postgres `COPY`; idempotent; timed |
| Backend + UI, deployed, video demo | Rails API + Next.js; Docker Compose locally; Render blueprint for hosting; demo script |

## Key decisions

1. **Salary is stored in the country's local currency, as a whole-number
   annual amount.** People are paid in local currency; converting on write
   would bake an exchange rate into payroll data. Within one country every
   statistic is in local currency. Cross-country views convert to USD with a
   fixed, dated reference-rate table (`countries.usd_per_unit`), clearly
   labelled — mixing rupees and dollars in one average would be meaningless.
2. **Currency is not stored on the employee.** It is a property of the
   country, so it cannot drift out of sync.
3. **Medians and quartiles next to averages.** Pay is right-skewed; one
   executive moves the average, not the median. HR teams reason in bands
   (P25–P75), so the UI draws pay bands everywhere.
4. **Compa-ratio** (salary ÷ median of peers with the same job title in the
   same country) is the standard HR measure of where someone sits in their
   band. It powers the pay review list (below 0.80 or above 1.20, peer groups
   of 5+ only so small groups don't produce noise).
5. **Aggregates run in Postgres** (`PERCENTILE_CONT`, `width_bucket`, grouped
   queries over an index on `(country_code, job_title)`), not in Ruby: one
   round-trip per view, fast at 10k and still fine at 10× that.
6. **Search uses a trigram index** (`pg_trgm`) so "contains" search on name,
   email or code stays fast as the table grows.
7. **Seeding uses Postgres `COPY`**, not one INSERT per row: a single
   streamed statement, inside a transaction, after a `TRUNCATE` — so it is
   idempotent and safe to run repeatedly. The generator is deterministic
   (fixed random seed) so every engineer gets the same data.
8. **API-first Rails** (JSON only) and a separate **Next.js** UI. The UI calls
   `/api/*`, which Next.js proxies to Rails — one origin in the browser, no
   CORS, and the API stays usable on its own.
9. **Component library: React Aria Components** (unstyled, accessible
   primitives from Adobe) with a small custom design system. Keyboard and
   screen-reader behaviour comes from the library; the look is our own rather
   than a recognisable kit. Charts with **Observable Plot**; server state with
   **TanStack Query**; forms with **react-hook-form + zod**.

10. **Pay calculation rules** (`Payroll::Calculator`, pure Ruby and unit
    tested): total target pay = base + allowances + target bonus; monthly
    fixed pay = (base + allowances) ÷ 12; each unpaid day costs base ÷ 12 ÷
    working days in the month; paid and sick leave cost nothing. All amounts
    are gross. Tax and statutory deductions differ by country and are out of
    scope.
11. **Attendance is monthly, not daily.** One row per person per month holds
    what payroll needs (working days and leave by kind; present days are
    derived so the row can't contradict itself). Daily punches or leave
    requests would add 2.5 million rows a year for a question the HR manager
    here doesn't ask.
12. **Reporting lines are a self-reference** (`manager_id`) with the database
    nullifying it if a manager is deleted, and the model rejecting loops.

## Scope decision: how much HR?

The brief asks for a salary tool. Attendance, leave and reporting lines were
added only where they change pay or how it is understood: unpaid leave
reduces pay, leave balance is part of the cost of a person, and the manager
is who approves a raise. Leave requests, approvals, holiday calendars and
timesheets were left out on purpose.

## Out of scope (on purpose)

Authentication/roles, salary history, live FX rates, tax and statutory
deductions, public holidays, leave requests and approvals, audit log. Each is
listed in `docs/trade-offs.md` with how it would be added.
