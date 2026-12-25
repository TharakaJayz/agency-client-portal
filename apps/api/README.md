# @agency/api

NestJS 12 REST API for the Agency Client Portal (Express adapter, ESM).

## Run it

```bash
pnpm services:up                 # from the repo root: Postgres, S3 stand-in, Mailpit
cp .env.example .env             # in this folder; the defaults match the Docker services
pnpm dev                         # http://localhost:4000/api/health
```

If port 4000 is busy, run `PORT=4001 pnpm dev`.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start with file watching |
| `pnpm build` | Compile to `dist/` |
| `pnpm db:migrate` | Create and apply a migration after editing `prisma/schema.prisma` |
| `pnpm openapi` | Write `openapi.json` (or run `pnpm api:client` at the root) |
| `pnpm lint` / `pnpm typecheck` | ESLint (shared config) / `tsc --noEmit` |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | End-to-end tests (Supertest) against the `agency_test` database. Needs `pnpm services:up`; migrations are applied automatically and every table is emptied between files |

Every environment variable is validated at start-up: see `src/config/env.validation.ts`.
