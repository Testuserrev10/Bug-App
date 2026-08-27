# QA Command Center

Enterprise QA workspace for bug tracking, test health, and release readiness.

## Prerequisites

- Node.js 22+
- pnpm 10+
- MySQL 8+

## Environment

Copy `.env.example` to `.env` and set `DATABASE_URL` to a MySQL database. `SESSION_SECRET` must be a random value of at least 32 characters. `NEXT_PUBLIC_API_URL` and `WEB_ORIGIN` identify the web and API origins.

## Setup

```bash
corepack pnpm install
corepack pnpm db:generate
corepack pnpm db:migrate
corepack pnpm db:seed
```

## Development

```bash
corepack pnpm dev
```

The web app is served on port 4173 and the API on port 4174. The seeded evaluation workspace uses demo users; no third-party credentials are required.

## Quality checks

```bash
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm build
```

Deployments should run reviewed Prisma migrations before starting the API. External integrations are intentionally optional.
