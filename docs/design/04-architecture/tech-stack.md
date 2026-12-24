# Architecture and tech stack

Diagram: [architecture.drawio](architecture.drawio). Page 1 is the system and page 2 is inside the API.
Inputs: the scope (26 stories), the flows, the wireframes and the data model (14 tables).

## 1. Architecture: modular monolith

One **Next.js web app**, one **NestJS API** split into feature modules, and one **PostgreSQL** database, plus managed external services (storage, email, Stripe).

**Why it fits this project's scale**
- It's a single-developer MVP, with tens of agencies at most at first. One API is simple to build, test, deploy and debug.
- Feature modules give clear boundaries, so a module could be split out later if it ever needed to be.
- **Not chosen:**
  - **Microservices:** many deployments, network calls and distributed data with no benefit at this size.
  - **Serverless functions:** cold starts, and harder scheduled jobs and webhooks.
  - **Next.js-only full stack:** a weaker backend story, and we want NestJS experience.

**Main rules**
- The browser never touches the database. Every data request goes through the API's auth → tenant → role checks.
- Files move straight between the browser and storage using short-lived signed URLs, so the API stays light.
- The Next.js app only renders pages and calls the API. All business rules live in the API.
- Only signed Stripe webhooks change the plan.

## 2. Stack

| Layer | Choice | Why | Alternatives considered |
| --- | --- | --- | --- |
| Language | TypeScript everywhere | One language, with types shared from the database to the UI | — |
| Monorepo | pnpm workspaces + Turborepo | Fast installs, cached builds, one repo for web + api + shared code | Nx (heavier), separate repos (types drift) |
| Frontend | Next.js (App Router) | Already familiar; server rendering; routing and layouts built in | Vite + React SPA |
| UI | Tailwind CSS + shadcn/ui | Professional look, accessible components, the code is ours to customise | MUI / Mantine (generic look), Tailwind only (slower) |
| Data fetching (web) | TanStack Query + generated API client | Caching, loading and error states, refetch after changes | Plain fetch |
| Forms (web) | React Hook Form + Zod | Standard pairing with shadcn/ui forms | Formik |
| Backend | NestJS | Structured modules, DI, guards for roles and tenants. Also a learning goal | Express (no structure), Fastify |
| Validation (API) | class-validator DTOs + global ValidationPipe | Nest's standard approach; the same DTOs produce the Swagger docs | nestjs-zod |
| API docs and types | @nestjs/swagger → OpenAPI → generated typed client (e.g. openapi-typescript + openapi-fetch) | Frontend types always match the API, and there's a live docs page for reviewers | Shared Zod package, hand-written types |
| Database | PostgreSQL | Relational data, constraints, enums, partial indexes, citext | MySQL, MongoDB (weak fit for relational tenant data) |
| ORM | Prisma | Typed queries, readable schema, migrations; the data dictionary maps 1:1 | TypeORM, Drizzle |
| Background work | Direct email sending; Cloud Scheduler → internal endpoint for the nightly demo reset (ADR-011) | No extra infrastructure; works with Cloud Run scale-to-zero | @nestjs/schedule (doesn't fire when scaled to zero), BullMQ + Redis |
| Testing | Vitest + Supertest (API unit and e2e), Playwright (key user flows) | Nest 12 defaults, plus real browser tests of the 3 main flows | Vitest |
| Code quality | ESLint + Prettier, strict TS (`strict: true`) | Consistent code | — |
| CI | GitHub Actions: lint, type-check, test, build | Free, standard | — |
| Local dev | Docker Compose for PostgreSQL + RustFS (local S3) + Mailpit (email catcher) | One command to start dependencies | Installing Postgres locally |

## 3. Infrastructure (decided in Step 5)

See the [decision log](../05-decisions/decision-log.md) for the reasons behind each choice.

| Topic | Decision |
| --- | --- |
| Authentication | Own auth: argon2id, 15-minute JWT access cookie, 7-day rotating refresh token (ADR-002) |
| Web ↔ API | Next.js proxies `/api/*` to Cloud Run, so cookies are first-party (ADR-003) |
| Multi-tenancy | Shared DB + `agencyId`; guard + Prisma extension + cross-tenant tests (ADR-004) |
| Hosting | Firebase App Hosting (web), Cloud Run us-east4 (API) (ADR-007) |
| Database | Neon PostgreSQL, us-east-1 (ADR-006) |
| File storage | Amazon S3 us-east-1, presigned POST/GET; RustFS locally (ADR-008) |
| Email | Gmail SMTP via Nodemailer; Mailpit locally; Resend later (ADR-009) |
| Payments | Stripe Checkout + Portal, Pro $19/month, test mode (ADR-010) |
| Scheduled jobs | Cloud Scheduler → `/internal/demo/reset` (ADR-011) |

## 4. NestJS module map

| Module | Core feature / stories | Uses |
| --- | --- | --- |
| AuthModule | F1 · US-01–04 | Mail |
| WorkspaceModule | F2 · US-05, 09, 10 | Storage |
| InvitesModule | F2 · US-06–08 | Notifications, Billing (limits) |
| ClientsModule | F3 · US-11 | Billing (limits) |
| ProjectsModule | F3 · US-12–14 | Billing (limits) |
| UpdatesModule | F4 · US-15–18 | Files, Notifications |
| FilesModule | F5 · US-19 | Storage |
| DashboardModule | F6 · US-20, 21 | — |
| NotificationsModule | F6 · US-22 | Mail |
| BillingModule | F7 · US-23, 24 | — |
| DemoModule | F7 · US-25 | — |
| Shared: Prisma, Config, Storage, Mail, Common | — | — |

US-26 (responsive) is handled in the web app.
