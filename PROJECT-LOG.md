# Project log: Agency client portal

A short, running summary of what we've done, updated after every step. It doubles as a playbook for the next project.

---

## Timeline

### Phase 1: Idea
- Not logged here (done before this log started).

### Phase 2: MVP scope ✅
- Brainstormed 38 features and sorted them into Must (26), Nice-to-have and Later.
- Grouped the 26 must-haves into 7 core features.
- Wrote user stories US-01 to US-26, each with acceptance criteria.
- Wrote the "Not building" list.
- Clarified billing: the **agency owner pays us** a Free/Pro subscription (SaaS). Clients never pay. Agency→client invoices are "Later".
- Output: [Phase-2-MVP-Scope.md](docs/planning/Phase-2-MVP-Scope.md)

### Phase 3: Design ✅ (signed off 2026-12-19)
- **Planning:** chose the tools and stack (see Decisions) and agreed to work one step at a time with a review after each step.
- **Step 0, setup ✅:** created the tracker [Phase-3-Design.md](docs/planning/Phase-3-Design.md), the design pack index [docs/design/README.md](docs/design/README.md) and the folders. Installed the VS Code Draw.io extension.
- **Step 1, user flows ✅:** [user-flows.drawio](docs/design/01-user-flows/user-flows.drawio) has an overview page plus 7 flows (onboarding, post update, client approval, invite, reset password, upgrade/billing, demo). Approved with all assumptions accepted (see Decisions).
- **Step 2, wireframes ✅ approved:** [02-wireframes/index.html](docs/design/02-wireframes/index.html) has 27 clickable low-fi HTML screens (public/auth, agency, client, emails). Each screen has notes (roles, stories, other states). All 26 stories are covered and there are no broken links.
- **Step 3, ER design ✅ approved:** [er-diagram.drawio](docs/design/03-data-model/er-diagram.drawio) has a detailed tables page and an overview page. [data-dictionary.md](docs/design/03-data-model/data-dictionary.md) covers 14 entities, 6 enums, the relationships, indexes and code-level rules. Both are generated from one schema definition, so they always match.
- **Step 4, architecture ✅ approved:** [architecture.drawio](docs/design/04-architecture/architecture.drawio) has a system page and an inside-the-API page (request pipeline + 11 feature modules + 5 shared modules). [tech-stack.md](docs/design/04-architecture/tech-stack.md) lists each choice with why and alternatives, a module → story map and the Step 5 placeholders.
- **Step 5, key decisions ✅ approved:** [decision-log.md](docs/design/05-decisions/decision-log.md) has 14 ADRs (auth, web↔API proxy, tenancy, roles, DB, hosting, S3, email, Stripe, scheduler, domain, config/secrets, security). Free-tier limits checked against official sources. The architecture diagram and tech stack were updated to match.
- **Step 6, API contract ✅ approved:** [api-contract.md](docs/design/06-api/api-contract.md) has the conventions (base `/api`, cookie auth, 404 tenant rule, error format with codes, pagination), shared TS types, the S3 upload flow, 56 endpoints in 10 modules with roles, requests, responses and errors, and a story → endpoint table (all 26 covered).
- **Step 7, folder structure and conventions ✅ approved:** [folder-structure.md](docs/design/07-conventions/folder-structure.md) covers the monorepo layout, NestJS module shape, Next.js routes (`/app` agency, `/portal` client), packages and Docker services. [coding-conventions.md](docs/design/07-conventions/coding-conventions.md) covers naming, TS, API and web rules, testing, the git workflow, env vars and linting.

### Phase 4: Plan the work ✅
- Started: choosing the task board tool. No fixed weekly schedule; work happens whenever there's free time, so milestones are ordered by sequence, not calendar dates.
- Board tool: **GitHub Projects** (issues + milestones, managed with the `gh` CLI). **One public monorepo** for web + api.
- **Task breakdown ✅ approved:** [task-breakdown.md](docs/planning/task-breakdown.md) has 66 tasks (2–4 h each) in 8 demo-able milestones (M0 Foundations → M7 Launch polish), 227 h estimated / 341 h with +50%, a story → task table and a session-by-session order for M0.
- **GitHub set up ✅:** public repo [TharakaJayz/agency-client-portal](https://github.com/TharakaJayz/agency-client-portal) with the first commit (scope, design pack, task plan); 7 labels (area + size), 8 milestones (M0–M7), 66 issues (#1–#66 = T01–T66) and the board [Agency Client Portal](https://github.com/users/TharakaJayz/projects/1) (Todo / In Progress / Done). Commits use the GitHub no-reply email to keep the real address out of public history.

### Phase 5: Build
- **M0 Foundations, T01 monorepo init ✅:** root `package.json` (private, pinned `packageManager`, `engines`), `pnpm-workspace.yaml` (`apps/*`, `packages/*`), Turborepo with `turbo.json` tasks (build, lint, typecheck, test, dev) and matching root scripts, `.nvmrc` (24), `.editorconfig`. Phase 2/3 docs moved to `docs/planning/` and links fixed. README has a "Run locally" section.
- **M0 T02 shared config ✅:** `packages/config` (`@agency/config`) exports `tsconfig.base.json` (strict + `noUncheckedIndexedAccess`), a Prettier config and an ESLint flat config (typescript-eslint strict, no `any`, sorted imports, no import cycles, Prettier last). Root `prettier.config.mjs` re-exports it; `pnpm format` / `format:check` added. Rules proven on a throwaway bad file.
- **M0 T03 Docker services ✅:** `docker-compose.yml` runs Postgres 16 (databases `agency` + `agency_test` via an init script, healthcheck, named volume), an S3 stand-in with a one-shot setup job that creates the bucket and CORS rule, and Mailpit. `pnpm services:up/down` added. Verified: both databases exist, presigned POST works and rejects over-size uploads, CORS preflight answers.
- **M0 T04 NestJS scaffold ✅:** `apps/api` (`@agency/api`, NestJS 12 on Express, ESM) extends the shared tsconfig and ESLint. `main.ts` + `app.setup.ts` apply the `/api` prefix, helmet, cookie-parser and a global `ValidationPipe` (shared with the e2e tests). `ConfigModule` validates every env var with Zod at start-up (`.env.example` matches the Docker services). `nestjs-pino` gives structured logs with credentials redacted. `GET /api/health` returns `{ status: "ok" }`. Vitest unit + e2e tests pass. Removed the CLI's default Observe telemetry, oxlint and mau.
- **M0 T05 Prisma schema ✅:** all 14 tables and 6 enums in `apps/api/prisma/schema.prisma` (snake_case via `@@map`/`@map`, uuid ids, `citext` emails, `DESC` indexes, the partial unique index on pending invites) plus hand-written CHECK constraints in the `init` migration. Applied to the local database; a second `migrate dev` shows no drift. `PrismaService` (Prisma 7 + `@prisma/adapter-pg`) is a global Nest provider; the client is generated into `src/generated` (git-ignored) on install. Note: done by Claude at the user's request, although the learning guide marks T05 as hand-code.
- **M0 T06 common building blocks ✅:** `AppException` + `ErrorCode` list, a global filter that turns every error into `{ statusCode, code, message, details }` (Prisma P2002 → 409, P2025 → 404, unknown → generic 500 with the real error only in the logs), validation → `422 VALIDATION_FAILED` with per-field details, a pipe that trims body strings, `PageQueryDto` + `Page<T>`. Swagger UI at `/api/docs` (not in production) and `pnpm openapi` writes `apps/api/openapi.json`.
- **M0 T07 Next.js scaffold ✅:** `apps/web` (`@agency/web`, Next.js 16.5 App Router, React 19, Tailwind 4, Cache Components on) with shared tsconfig + ESLint (plus Next and React Hooks rules). shadcn/ui initialised (Base UI primitives). Root `Providers` (TanStack Query, Sonner toasts); route shells for public pages `(public)`, the agency area `/app` (sidebar) and the client area `/portal`; `not-found` and `error` pages. Production build and a run check pass.
- **M0 T08 typed API client ✅:** `packages/api-client` (`@agency/api-client`): `openapi-typescript` turns `apps/api/openapi.json` into `schema.d.ts` (committed) and `createApiClient()` wraps `openapi-fetch` with `credentials: 'include'`. `pnpm api:client` regenerates both. `apps/web/src/lib/api.ts` uses the same origin in the browser and `API_URL` on the server; `next.config.ts` rewrites `/api/*` to the API. Checked end to end: `localhost:3010/api/health` → NestJS.
- **M0 T09 CI ✅:** `.github/workflows/ci.yml` runs on every push to `main` and every PR: install (frozen lockfile), format check, lint, typecheck, Prisma migrations on a Postgres 16 service, unit tests, API e2e tests, build, and a check that `openapi.json` and the typed client are committed up to date. Dependabot (monthly, grouped) and a PR template with the conventions checklist.
- **M0 T10 API test setup ✅:** e2e tests always use the `agency_test` database (`test/setup/env.ts`, overridable with `TEST_DATABASE_URL`), migrated once per run (`globalSetup`), files run one at a time. Helpers: `createTestApp()` (same setup as production), `truncateAll()` (refuses any database not ending in `_test`), factories for users, agencies with owners, members, client companies and projects. New e2e tests prove the schema rules: citext emails, one pending invite per email, the client-company CHECK, the decision-note CHECK. 16 e2e tests pass locally.
- **Build playbook started:** [docs/build-playbook.md](docs/build-playbook.md) is an ordered, reusable step-by-step guide (Phase 1 → M0 T10 so far), updated after every task.
- **M0 T11 API deployed ✅:** live at https://agency-api-aqbhqd4duq-uk.a.run.app (`/api/health` → ok). GCP project `agency-portal-55084386` (us-east4): Artifact Registry, deployer + runtime service accounts, keyless GitHub login (Workload Identity Federation, this repo only), Secret Manager (`database-url`, `direct-url`, `jwt-access-secret`), $5 budget alert. Neon Postgres 16 (AWS us-east-1) migrated by the workflow. `deploy-api.yml` runs after green CI on `main`: migrate → build → push → deploy (min 0 / max 2) → smoke test. Setup is scripted in `infra/gcp-setup.sh`.
- **M0 T12 web deployed ✅:** Firebase App Hosting backend `agency-web` (us-east4, same GCP project, GitHub connected to this repo only, root `apps/web`, automatic rollouts from `main`): https://agency-web--agency-portal-55084386.us-east4.hosted.app. `apphosting.yaml` sets `API_URL` (build + runtime) and 0–2 instances; the landing page pings `/api/health` to wake the API. Verified: pages render and `<web>/api/health` reaches Cloud Run through the rewrite. The API's `WEB_URL` now points at the site. The pnpm monorepo (shared `packages/api-client`) built without extra settings.
- **M0 Foundations complete 🎉:** both apps deployed, CI + automatic deploys, local services, schema, error format, typed client, test setup.
- **M1 T13 hashing and token utilities ✅ (PR #75, 2026-12-25):** `hashPassword`, `verifyPassword` (argon2id, 19 MiB), `sha256`, `generateToken` (256-bit) and `safeEqual`. Tests written first, functions hand-coded. First task through branch → PR → green CI → squash merge. Also merged Dependabot PRs #67 to #69 (GitHub Actions versions).
- **M1 T14 mail module ✅ (PR #76, 2026-12-25):** `MailSender` contract, `SmtpMailSender` (Nodemailer: Mailpit locally, Gmail in production), `NotificationsService` with verify-email and password-reset emails, and an e2e test through Mailpit (also in CI). Gmail login comes from Secret Manager (`infra/mail-secrets.sh`). Written by Claude at the user's request.
- **M1 T15 sign-up ✅ (PR #78, 2026-12-27):** `POST /api/auth/signup` creates user + agency + Owner membership in one transaction, stores only the hash of the verify token and emails the link after the commit. Duplicate email → `409 EMAIL_TAKEN`, decided by the unique index. Shared limit of 20 requests an hour until T21. Written by Claude at the user's request.
- **M1 T16 verify email ✅ (2027-01-02):** `POST /api/auth/verify-email` uses up the emailed link and marks the address verified (`410 TOKEN_INVALID` for unknown, used or expired links). `POST /api/auth/resend-verification` always answers `202`, cancels older links and sends at most one email a minute per account. Returns `204` for now: signing in on verify comes with sessions in T17. Gmail delivery in production confirmed with a real sign-up. Written by Claude at the user's request.

---

## Decisions

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12 | Diagrams are draw.io files in the repo | Visual, editable in VS Code, and version-controlled. AI can write the XML directly, so no web tool is needed |
| 2026-12 | Wireframes are clickable low-fi HTML | Quick to change, clickable through the flows, can be checked on a phone |
| 2026-12 | Next.js + TypeScript frontend | Already familiar |
| 2026-12 | Separate NestJS + TypeScript API, in a monorepo | Shows backend skill and gives a clear API contract. NestJS was chosen in order to learn it (Node knowledge transfers) |
| 2026-12 | The owner must verify their email before reaching the dashboard | Trusted accounts. Accepting an invite also counts as verification |
| 2026-12 | One account belongs to one agency (MVP) | Simpler auth and tenancy. Inviting an already-registered email shows an error |
| 2026-12 | Any client user of the company can approve; the first decision is final | Simple and clear. To ask again, staff post a new update |
| 2026-12 | Only the Owner invites Staff; Owner and Staff can both invite Clients | Keeps team control with the Owner |
| 2026-12 | Emails go out only for approvals, invites and account events, not comments | Less noise and less to build |
| 2026-12 | A downgrade keeps data but blocks new items over the Free limits | No data loss |
| 2026-12 | Demo: visitor picks agency or client view; emails off; nightly reset | Shows both sides of the product safely |
| 2026-12 | Only the Stripe webhook changes the plan, never the redirect | The redirect can be faked |
| 2026-12 | Updates have a title as well as the text | Clearer lists and emails |
| 2026-12 | Dashboard "Recent activity" is built from the latest updates and approvals, not a full activity log | Meets US-20 without building the nice-to-have log |
| 2026-12 | Project Files tab (clients see it too). Images/PDF/ZIP/DOCX, max 20 MB; logo max 2 MB | Simple, safe limits |
| 2026-12 | Settings and Billing are Owner-only; Staff see Team as read-only | Owner controls the account |
| 2026-12 | Status is changed from the project page; archived projects are read-only and hidden by default | Simple project lifecycle |
| 2026-12 | Pro price is still TBD ("$X/mo") | Decide before billing is built |
| 2026-12 | Database: PostgreSQL | Relational data, strong constraints, enums, partial indexes |
| 2026-12 | UUID keys, `agencyId` on every tenant table, global User + Membership (UNIQUE userId) | Safe IDs; tenant isolation; one agency per account now, easy to allow several later |
| 2026-12 | Tokens (verify, reset, invite, refresh) stored only as hashes | A leaked DB can't be used to log in |
| 2026-12 | Approval decision stored on Update (no Approval table); no activity-log table | The first decision is final; the activity feed is derived from timestamps |
| 2026-12 | StripeEvent table for webhook idempotency | Stripe can send the same event twice |
| 2026-12 | Keep AuthToken and RefreshToken as technical tables | Single-use, expiring links and real logout / instant access removal need stored state |
| 2026-12 | Plan limits count non-archived projects; a removed member's User row is kept; a client company with projects can't be deleted; logo is `logoKey` on Agency | Defaults accepted when Step 3 was approved (can be revisited) |
| 2026-12 | Architecture: modular monolith (one NestJS API with feature modules + one Next.js app); pnpm + Turborepo monorepo | Right size for an MVP; microservices add cost with no benefit here |
| 2026-12 | Prisma ORM | Typed queries plus migrations; the data dictionary maps 1:1 to the schema |
| 2026-12 | Tailwind + shadcn/ui | Modern and professional-looking; you own the component code |
| 2026-12 | OpenAPI (Swagger) from NestJS → generated typed client for Next.js | Types stay in sync, and clients get live API docs |
| 2026-12 | Emails sent in-process; @nestjs/schedule cron for the demo reset; no queue or Redis | No extra infrastructure for the MVP |
| 2026-12 | TanStack Query, React Hook Form + Zod, class-validator DTOs, Docker Compose for local dev, GitHub Actions CI | Standard, well-documented choices (accepted with Step 4) |
| 2026-12 | Hosting direction: Firebase App Hosting (web), Cloud Run (API), Neon (Postgres), Resend (email). Budget alert set and Cloud Run min instances 0 | The user already has Blaze; about $0 at showcase traffic; Cloud SQL has no free tier. Final details go in Step 5 |
| 2026-12 | File storage: Amazon S3 (private bucket, presigned URLs, IAM user limited to one bucket, key in Secret Manager); MinIO for local dev | Widely used skill (new for the user); offline local testing; costs cents |
| 2026-12 | Region: US East for everything (Cloud Run us-east4, Neon and S3 us-east-1) | Biggest client market; services close together |
| 2026-12 | Free `web.app` domain; email via Gmail SMTP (Nodemailer) + Mailpit locally; Resend once a domain exists | $0; every feature still testable |
| 2026-12 | Pro plan $19/month (Stripe test mode) | Realistic small-agency SaaS price |
| 2026-12 | Auth details: argon2id, 15-min JWT cookie, 7-day rotating refresh token with theft detection, rate limits | Standard secure pattern |
| 2026-12 | Next.js proxies `/api/*` to Cloud Run | Browsers block cross-site cookies; no custom domain needed |
| 2026-12 | Cloud Scheduler triggers the demo reset (replaces the in-process cron) | Cloud Run scales to zero, so an in-process cron wouldn't fire |
| 2026-12 | AWS account: choose the Paid plan + $5 budget alert | Free-plan accounts close after 6 months; S3 costs cents |
| 2026-12 | Planning docs move to `docs/planning/` at build start; DB tables/columns in snake_case via Prisma `@@map`/`@map`; `git init` + GitHub repo at build start | Defaults accepted when Phase 3 was signed off |
| 2026-12 | Task board: GitHub Projects; one public monorepo (not separate web/api repos) | Agent and user can both manage it; issues link to commits/PRs; one link shows the whole product |
| 2026-12 | Milestones ordered, no calendar dates | The user works whenever there's free time |
| 2026-12 | Build our own auth in NestJS (not Firebase Auth) | Learning goal: the user wants to hand-code with support, not only vibe-code |
| 2026-12 | Root scripts call `turbo run <task>`; `test` depends on `^build`; `dev` is uncached and persistent | Turbo orders tasks across packages and caches results, so CI and local runs stay fast |
| 2026-12 | ESLint 9 + TypeScript 5.9 (not the newest 10 / 7) | `eslint-plugin-import` and `typescript-eslint` don't support ESLint 10 or TS 7 yet (pnpm peer check) |
| 2026-12 | Local S3 stand-in is RustFS, not MinIO | MinIO's free Docker images are gone from Docker Hub and quay.io; RustFS passed a presigned-POST size-limit test |
| 2026-12 | API tests use Vitest (not Jest); API lint uses the shared ESLint (not the CLI's oxlint) | Vitest is Nest 12's default and works with ESM; one lint ruleset for the whole repo |
| 2026-12 | Prisma 7.10 with the `partialIndexes` and `postgresqlExtensions` preview features | The whole data dictionary (citext, partial unique index) fits in the schema, so Migrate doesn't fight hand-written SQL |
| 2026-12 | `openapi.json` is written by a script (`pnpm openapi`) and committed | The web client (T08) is generated from it, and CI can check it is current without a running server |
| 2026-12 | Next.js 16: route protection goes in `proxy.ts` (the new name for `middleware.ts`) | Next 16 renamed the file convention; docs and T24 updated |
| 2026-12 | `@agency/api-client` ships TypeScript source (no build step); Next compiles it via `transpilePackages` | One less build step; the package is only used by the web app |
| 2026-12 | New GCP project `agency-portal-55084386` on the open "Firebase Payment" billing account | The old billing account was closed; a separate project keeps costs and permissions apart |
| 2026-12 | Keyless GitHub → GCP login (Workload Identity Federation), no service-account key files | Nothing long-lived to leak; only this repository can deploy |
| 2026-12 | Migrations run in the deploy workflow before the new image goes live | Code never runs against an older schema |
| 2026-12 | Web settings live in `apps/web/apphosting.yaml` (in git), not in the Firebase console | One source of truth, reviewed like code; the console fields stay empty |
| 2026-12 | Denied install scripts for esbuild, `skills` and `@scarf/scarf` (Swagger UI's install analytics) | pnpm 12 blocks unknown install scripts; only Prisma's are needed |
| 2026-12 | CHECK constraints written by hand in the migration | Prisma has no syntax for them and ignores them when diffing |
| 2026-12 | Extra indexes on foreign keys (`agency_id`, `client_company_id`) not listed in the data dictionary | Postgres doesn't index FKs automatically; cascading deletes and tenant filters need them |
| 2026-12 | Env validation with Zod (not class-validator) | Less boilerplate; Zod is already planned for the web forms |
| 2026-12 | `consistent-type-imports` is off for `apps/api` | `import type` on an injected class silently breaks NestJS dependency injection |
| 2026-12 | NestJS is written by Claude for now; user keeps a local, uncommitted `docs/learning/nestjs-concepts.md` | User wants to move forward and learn the framework later |
| 2026-12 | Postgres published on host port 5433 | 5432 was already used by another Postgres on the user's machine |
| 2026-12 | Prettier ignores `docs/` and `*.md` | Reformatting hand-written tables would only create noisy diffs |

---

## Playbook for the next project

1. **Idea:** one-paragraph pitch, the roles, the problem it replaces.
2. **Scope:** brainstorm features → sort M/N/L → group into 5–7 core features → user stories + acceptance criteria → "Not building" list → freeze.
3. **Design:** user flows → wireframes → ER diagram → architecture and stack → key decisions (ADRs) → API contract → folder structure and conventions.
4. **Working method:** one step at a time, review, then approve before the next step. Keep every artefact as a file in the repo.
5. **Tooling tips:**
   - `.drawio` files open in VS Code with the "Draw.io Integration" extension (page tabs at the bottom).
   - AI can generate `.drawio` XML and HTML wireframes straight into the repo, with no browser or extension needed.
   - Write down assumptions in each diagram's notes and confirm them before moving on.
   - Wireframes: one shared CSS file, greys only, a notes box per screen, and other states shown as dotted boxes. Add an "emails" screen too, since emails are part of the UI.
   - Add a story → screen coverage table to the wireframe index to catch missing features early.
   - ER: generate the diagram and the data dictionary from one schema definition. Keep two pages: detailed tables plus an entities-only overview. Leave repetitive links (tenant key, created-by) off the detailed page.
   - Architecture: draw two levels, the system (boxes + external services) and inside the API (request pipeline + modules). Map each module to the scope's core features and stories.
   - Decisions: one ADR per choice (context, decision, why, alternatives, consequences). Check free-tier limits against official pages, and look for platform catches (e.g. scale-to-zero breaks in-process cron).
   - API contract: conventions + shared types first, then one table per module (method, path, roles, request, response, errors). Use machine-readable error codes. Finish with a story → endpoint table.
   - Conventions: write the folder tree, one example module, a wireframe → route map, the full .env.example, and a PR checklist (tenant scope, roles, tests). Enforce what you can with lint and CI.
   - Planning: GitHub Issues + Milestones + a Projects board created via the `gh` CLI (needs `gh auth refresh -s project`); 2–4 h tasks, milestones that each end in a demo, estimate +50%, a story → task coverage table, and test work counted inside each API task (not as a separate phase).
   - Monorepo: pnpm workspaces + Turborepo; pin the package manager with `packageManager` and Node with `.nvmrc`; check every markdown link after moving docs (a small shell loop does it).
   - Shared config package: one place for tsconfig, ESLint and Prettier. Run `pnpm peers check` after installing, and prove each lint rule fires on a throwaway bad file.
   - Before choosing a tool in a design, pull its Docker image early: free images can disappear (MinIO). Test the one feature you depend on (here: presigned POST size limit), not just "it starts". Check host ports are free (`nc -z localhost <port>`).
   - New framework versions change the defaults (Nest 12: ESM, Vitest, oxlint, built-in telemetry). Read the generated files before building on them and remove what the design didn't ask for.
   - Put app-wide setup in one function (`configureApp`) that both `main.ts` and the e2e tests call, so tests run the app the way production does.
   - Prisma: create the first migration with `--create-only`, add what the schema can't express (CHECKs), then apply; run `migrate dev --create-only` again and expect an empty migration (no drift).
   - Generators now ship agent notes (`AGENTS.md`) saying "this version is newer than you know": read the bundled docs (`node_modules/next/dist/docs`) before writing framework code.
   - Next.js reads `rewrites()` at build time: the hosting build must have `API_URL` set, not only the runtime.
   - Make destructive test helpers check where they run (`truncateAll` refuses any database not named `*_test`).
   - Right after creating a GCP project, permissions can take a minute to apply: a PERMISSION_DENIED on the first run usually means "wait and re-run". Make setup scripts idempotent so re-running is safe.
