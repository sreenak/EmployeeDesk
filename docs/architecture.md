# Architecture

```mermaid
flowchart LR
  HR[HR Manager<br/>browser] -->|pages + /api/*| WEB

  subgraph WEB [Next.js 16 · web/]
    UI[App Router pages<br/>React Aria + design system]
    Q[TanStack Query<br/>cache + invalidation]
    P[/api/* rewrite<br/>proxy/]
    UI --> Q --> P
  end

  P -->|JSON| API

  subgraph API [Rails 8 API · api/]
    C[Controllers<br/>employees · meta · insights]
    M[Employee / Country models<br/>validations]
    IQ[Insights queries<br/>one SQL aggregate each]
    S[Seeding<br/>generator + COPY loader]
    C --> M
    C --> IQ
  end

  M --> DB[(PostgreSQL)]
  IQ --> DB
  S -->|COPY| DB
```

## Request flow

The browser only talks to the Next.js app. `/api/*` is rewritten to the Rails
API, so there is one origin (no CORS, no API URL in client code) and the API
remains independently usable and testable.

## Backend (`api/`)

| Layer | Files | Responsibility |
|---|---|---|
| Routes / controllers | `app/controllers/api/*` | HTTP, params, pagination, one error shape |
| Models | `app/models/{employee,country}.rb` | Validation, normalisation, currency/USD |
| Serializer | `app/serializers/employee_serializer.rb` | The JSON contract, explicit |
| Queries | `app/queries/insights/*` | Read-side aggregates in SQL (`PERCENTILE_CONT`, `width_bucket`) |
| Caching | `CachedJson`, `Insights::Cache`, `DataVersion` | ETag / 304 and server-side payload cache, keyed on a data version bumped in every write transaction |
| Seeding | `app/services/seeding/*` | Deterministic generator + `COPY` loader |

Writes go through ActiveRecord (validations); reads for insights go straight
to SQL — a small CQRS-style split that keeps both sides simple.

## Data model

```mermaid
erDiagram
  COUNTRIES ||--o{ EMPLOYEES : employs
  COUNTRIES {
    string code PK "ISO 3166-1 alpha-2"
    string name
    string currency "ISO 4217"
    decimal usd_per_unit "reporting reference rate"
  }
  DATA_VERSIONS {
    string name PK "employees"
    bigint version "bumped on every write"
  }
  EMPLOYEES {
    bigint id PK
    string employee_code "generated: EMP-000123"
    string full_name
    string email "unique, case-insensitive"
    string job_title
    string department
    string country_code FK
    bigint salary "annual, local currency"
    string employment_type "full_time | contractor"
    date hired_on
  }
```

Indexes: covering `(country_code, job_title, salary)` and
`(job_title, country_code, salary)` (index-only percentile scans),
`department`, unique `employee_code`, unique `lower(email)`, trigram GIN on
`full_name` and `email`. Check constraints: `salary > 0`, allowed
`employment_type`, positive `usd_per_unit`.

## Frontend (`web/`)

| Folder | Contents |
|---|---|
| `src/app/` | Routes (thin server components that render feature views) |
| `src/features/employees/` | List, detail, form + zod schema |
| `src/features/insights/` | Overview, countries, country, compare roles, pay review |
| `src/components/ui/` | Design system on React Aria Components; stat tiles, avatars, chips, bar lists |
| `src/components/charts/` | Pay band / band ladder (HTML + tested geometry), histogram (Observable Plot) |
| `src/lib/` | Typed API client, query hooks, formatting |

State: server state in TanStack Query (any employee change invalidates every
insight, because one salary moves medians everywhere); list filters live in
the URL so a filtered view can be shared or bookmarked.
