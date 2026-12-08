## What and why

<!-- What does this change do for HR users or for developers, and why is it needed? -->

## How to test

<!-- Steps a reviewer can follow, including any data or environment variables needed. -->

## Checklist

- [ ] Branched from an up-to-date `main` and rebased before opening (`git pull --rebase origin main`)
- [ ] `cd api && bin/rails test` passes
- [ ] `cd web && npm run lint && npm test` passes
- [ ] Tests added or updated for the changed behaviour
- [ ] README or `docs/` updated if setup, the API or behaviour changed
- [ ] New migrations made with `bin/rails generate migration`; no existing migration edited
- [ ] No secrets, `.env` files or passwords committed
- [ ] Every Claude review comment fixed or answered
- [ ] Approvals match `.claude/approvals.yml` (business code: 2 developers besides the author)
