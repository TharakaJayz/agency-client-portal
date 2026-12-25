# Agency Client Portal

A multi-tenant web app where a small agency (web, design or marketing) keeps its clients updated in one place. Staff post progress updates and files; each client logs in to see only their own projects, comment, and approve work or ask for changes.

> **Status:** design phase complete, implementation starting. Nothing is built yet; this repo currently holds the product scope, the full design pack and the task plan.

## Planned stack

Next.js (App Router) · NestJS · PostgreSQL (Prisma) · Amazon S3 · Stripe (test mode) · Firebase App Hosting + Cloud Run

## Run locally

Requires Node 24 (see `.nvmrc`).

```bash
corepack enable pnpm   # installs the pinned pnpm version
pnpm install
pnpm lint              # also: build, dev, typecheck, test (run through Turborepo)
pnpm format            # Prettier (format:check in CI)
pnpm api:client        # after changing API endpoints: regenerate openapi.json and the typed web client
```

### Local services

```bash
pnpm services:up     # Postgres, S3 stand-in (RustFS), Mailpit
pnpm services:down   # stop them (data is kept; add `-v` to docker compose down to wipe it)
```

| Service | URL / port | Notes |
| --- | --- | --- |
| Postgres | `localhost:5433` | user/password `app`, databases `agency` and `agency_test` |
| S3 (RustFS) | API `localhost:9000`, console `localhost:9001` | keys `minioadmin`/`minioadmin`, bucket `agency-portal-local` |
| Mailpit | inbox `localhost:8025`, SMTP `1025` | catches every email the app sends |

The monorepo layout: `apps/` for the deployable apps (web, api) and `packages/` for shared code. Both are empty until tasks T02 to T08.

## Documentation

| What | Where |
| --- | --- |
| Product scope and user stories | [Phase-2-MVP-Scope.md](docs/planning/Phase-2-MVP-Scope.md) |
| Design pack (flows, wireframes, ER, architecture, decisions, API, conventions) | [docs/design/](docs/design/README.md) |
| Task breakdown and milestones | [docs/planning/task-breakdown.md](docs/planning/task-breakdown.md) |
| Progress log | [PROJECT-LOG.md](PROJECT-LOG.md) |
| Step-by-step build playbook (reusable) | [docs/build-playbook.md](docs/build-playbook.md) |

Open [docs/design/02-wireframes/index.html](docs/design/02-wireframes/index.html) in a browser to click through the wireframes.
