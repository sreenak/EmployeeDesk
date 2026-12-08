# Trade-offs and what I'd do next

| Decision | Why | Cost / what would change it |
|---|---|---|
| Salary in **local currency**, USD only for comparison | That is how people are paid; no exchange rate baked into payroll data | Cross-country views depend on a rate table |
| **Fixed reference FX rates** in `Country::REFERENCE` | Deterministic, testable, explainable ("reporting rates as of …") | Not live. Next: a dated `fx_rates` table refreshed daily, insights pinned to a rate date |
| **Median + quartiles** alongside average | Pay is skewed; HR reasons in bands | More numbers on screen — mitigated by drawing bands instead of listing them |
| **Compa-ratio vs same title + country**, peer groups ≥ 5 | Standard HR measure; small groups are noise | Ignores level/tenure. Next: job levels (L1–L6) as part of the peer group |
| Insights computed **on request in SQL** | Always correct after an edit; < 60 ms at 10k rows | At ~1M rows: materialised views refreshed on write, or a nightly snapshot |
| **Offset pagination** | Simple, supports "page N of M" | Deep pages slow at very large sizes → keyset pagination |
| **Hard delete** | The brief asks for delete | Real HR needs history: soft delete + an audit log of salary changes |
| **HR sign-in with email + password and a bearer token** | Simple to run anywhere (no identity provider), and every API call is protected. Tokens are random, stored only as digests, expire after 12 h and are revoked on sign-out | The token sits in `localStorage`, so an XSS bug could read it; an httpOnly cookie would not. No password reset or account management UI yet (accounts are seeded or made in the console). Next: SSO, roles (HR admin vs. viewer), field-level access to salary, audit of who changed what |
| **Attendance and leave only as far as they affect pay** (monthly rows, no leave requests) | The brief is a salary tool; unpaid leave changes pay and leave balance is part of a person's cost | Not a leave system: no requests, approvals or holiday calendars. Next: a leave-request workflow writing into `attendance_months` |
| **Working days = Monday to Friday** | Simple and the same everywhere | Ignores public holidays, which differ by country and year. Next: a holiday calendar per country |
| **Gross pay only** | Tax and statutory deductions (PF, NI, social security…) are country-specific law | "Payable" is before tax. Next: per-country deduction rules, ideally from a payroll provider |
| **Manager picker searches the server** | 10,000 names don't belong in a dropdown | Needs two typed characters before it suggests anyone |
| `COPY` seeding with `TRUNCATE` | ~1.9 s for 10,000 employees and 103,000 attendance months, idempotent, transactional | Seeding wipes manual edits by design (it is a dev/demo tool); production start uses `employeedesk:seed_if_empty` instead |
| **React Aria Components** + own styles instead of a styled kit | Accessibility from a mature library, a look that is ours | More CSS to own than with a ready-made kit |
| Pay bands drawn with **HTML/CSS percentages**, histogram with **Observable Plot** | Bands are simple and responsive without measuring the DOM; Plot handles axes well | Two charting approaches; acceptable for two chart types |
| Next.js pages as **client components** fetching via TanStack Query | Highly interactive (filters, edits, instant invalidation) | No server-rendered data on first paint. Next: prefetch on the server and hydrate the query cache |

## Not built (yet)

* Salary history and effective-dated changes (raises, promotions)
* Equity, and bonuses actually paid (only targets are recorded)
* CSV import/export for bulk updates
* Gender/diversity pay-gap analysis (needs data the brief doesn't include, and careful handling)
* Audit log of who changed what
