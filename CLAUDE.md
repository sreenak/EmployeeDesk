# EmployeeDesk: team rules

Salary management portal for HR. `api/` is a Rails 8 JSON API on PostgreSQL;
`web/` is a Next.js app that proxies `/api/*` to it. Several developers work in
this repository at once, so these rules keep `main` working and reviews
consistent. Claude Code loads this file for everyone, and `/code-review` checks
pull requests against the "Review rules" below.

## Branches and pull requests

- Never commit or push to `main` directly. All changes reach `main` through a
  pull request.
- One feature or fix per branch, named `feature/<short-name>`,
  `fix/<short-name>` or `chore/<short-name>` (for example `feature/hr-login`).
- Start every branch from an up-to-date `main`:
  `git checkout main && git pull && git checkout -b feature/<name>`.
- Before opening a pull request, and again before merging, bring in the latest
  `main` with `git pull --rebase origin main` and run the checks below.
- Keep pull requests small, under about 400 changed lines where possible.
  Split large features into several pull requests.
- Fill in the pull request template.
- Who must approve depends on what the pull request changes.
  `.claude/approvals.yml` sets this, and when a pull request touches several
  kinds of files, the strictest one applies:

  | Change | Approval needed |
  |---|---|
  | Docs only (`README.md`, `docs/`) | The developer who made it. Claude may open these pull requests; a developer then approves |
  | Styles only (`*.css`) | The developer who made it |
  | Other code, 20 lines or fewer, Claude's review passes | The developer who made it |
  | Other code (larger, or the review fails) | 1 developer besides the author |
  | Business code: `api/app`, `api/db`, `api/config`, `api/lib`, `web/src/lib`, `web/src/features/auth` | 2 developers besides the author |
  | Review rules, `CLAUDE.md`, `.github/` | 1 developer besides the author |

- Claude reviews code pull requests and comments, but never approves them.
- The author fixes or answers every review comment before merging. Use
  "Squash and merge".
- Delete the branch after merging.

## Checks to run before opening a pull request

```bash
cd api && bin/rails test
cd web && npm run lint && npm test   # needs Node 24; Vitest 5 fails to start on Node 22.12
```

Run `cd web && npm run build` as well when you change routing, layouts or
configuration.

## Review rules

These are the project rules a review should check, in addition to bugs.

### API (`api/`)

- Every controller inherits from `ApplicationController`, which requires a
  signed-in HR user (`Authentication` concern). Skip `authenticate_hr_user!`
  only for routes that must work while signed out, and say why in the pull
  request.
- Errors use the shared shape `{ error: { code, message, fields? } }` via
  `render_error` / `render_validation_errors`. Do not render other error
  formats.
- Any model change that affects what insights report must bump the data version
  in the same transaction (see `DataVersion.bump!` in `Employee`), or cached
  insights will be stale.
- Read endpoints that are cached use `render_cached` from `CachedJson`.
- New request tests are signed in by default (`SignedInRequests` in
  `test/test_helper.rb`). Pass `signed_in: false` to test the signed-out case.
- Create migrations with `bin/rails generate migration`, which gives each one a
  unique timestamp. Never edit a migration that is already on `main`; add a
  new one.
- Salaries are stored in each country's currency. Convert to USD only for
  cross-country views, using the rates in `countries`.

### Web (`web/`)

- All API calls go through `web/src/lib/api.ts`, which adds the bearer token
  and handles errors. Do not call `fetch` directly from components.
- Server data is loaded with TanStack Query hooks in `web/src/lib/queries.ts`.
- Use the shared components in `web/src/components/ui/` (built on React Aria)
  rather than plain inputs and buttons, so keyboard and screen-reader support
  stays consistent.
- Pages that need the signed-in user call `useCurrentUser()`.

### Every change

- Add or update tests for the behaviour that changed.
- Update `README.md` or `docs/` when setup, the API or user-visible behaviour
  changes.
- Never commit secrets, `.env` files, passwords or API keys. Configuration comes
  from environment variables.
