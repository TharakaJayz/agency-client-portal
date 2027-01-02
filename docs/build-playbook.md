# Build playbook: from idea to launched SaaS, step by step

A reusable, ordered checklist for building a full-stack product. Each step is written
from what actually happened on the **Agency Client Portal** (this repo), so it includes
the commands, the "done when" check and the traps we hit.

- **How to use it:** go top to bottom. Don't start a step until the previous one's
  "done when" is true. Swap the stack choices for your own; the order still applies.
- **Living document:** a new section is added after each step of this project.
  Status markers: ✅ done in this project · 🔜 next · ⬜ not reached yet.
- **Related:** [PROJECT-LOG.md](../PROJECT-LOG.md) (what happened and why, with dates) ·
  [task-breakdown.md](planning/task-breakdown.md) (this project's task list).

**Stack used here:** pnpm + Turborepo monorepo · NestJS 12 API · Next.js 16 web ·
PostgreSQL 16 + Prisma 7 · S3 (RustFS locally) · Mailpit · Vitest + Supertest ·
GitHub Actions · Cloud Run + Neon + Firebase App Hosting.

---

## Working method (applies to every step)

1. **One step at a time.** Finish, review, approve, then start the next one.
2. **Every artefact is a file in the repo:** diagrams, wireframes, decisions, plans.
3. **Write down the decision and the reason** (PROJECT-LOG decisions table or an ADR)
   whenever you deviate from the design.
4. **Verify, don't assume:** run it, open it, test the one feature you depend on.
5. **Close the loop after each task:** log entry → commit (`closes #N`) → push → CI green
   → board card to Done.

---

## Phase 1: Idea ✅

- [ ] One-paragraph pitch: who it's for, the problem, what it replaces (email threads, spreadsheets...).
- [ ] The roles (here: Owner, Staff, Client) and who pays (here: the agency, never its clients).

**Done when:** you can explain the product and its users in 30 seconds.

## Phase 2: MVP scope ✅

1. Brainstorm every feature (we had 38).
2. Sort them: **Must / Nice-to-have / Later**.
3. Group the musts into **5–7 core features**.
4. Write user stories with acceptance criteria (US-01 … US-26).
5. Write a **"Not building"** list. It protects the scope later.
6. Freeze the scope.

**Done when:** the scope doc is frozen and every must-have has a story.
**Output here:** [Phase-2-MVP-Scope.md](planning/Phase-2-MVP-Scope.md)

## Phase 3: Design before you build ✅

Do these in this order: each one feeds the next.

| Step | Output | Tips |
| --- | --- | --- |
| 1. User flows | `.drawio`, one page per flow, swimlanes per role | Include error paths and decision diamonds |
| 2. Wireframes | Clickable low-fi HTML, one shared CSS, greys only | Add a story → screen coverage table; include email screens |
| 3. ER diagram + data dictionary | Generate both from one schema definition | Tenant key on every tenant table; tokens stored as hashes |
| 4. Architecture + tech stack | System view + inside-the-API view | Modular monolith unless you have a real reason not to |
| 5. Key decisions (ADRs) | Context, decision, why, alternatives, consequences | Check free-tier limits on official pages; look for platform catches (scale-to-zero kills in-process cron) |
| 6. API contract | Conventions, shared types, one table per module | Machine-readable error codes; story → endpoint table |
| 7. Folder structure + conventions | Repo tree, module shape, route map, `.env.example`, PR checklist | Enforce what you can with lint and CI |
| 8. Review + sign-off | Traceability: every story → flow/screen, entity, endpoint | |

**Done when:** you could hand the design pack to another developer.
**Output here:** [docs/design/](design/README.md)

## Phase 4: Plan the work ✅

1. Break the work into **2–4 hour tasks**, grouped into **milestones that each end in a demo**.
2. Estimate, then add **+50%**.
3. Map every story to tasks (coverage table).
4. Count tests inside each task, not as a separate phase.
5. Create the board: GitHub Issues + Milestones + Projects via the `gh` CLI
   (`gh auth refresh -s project` first). One issue per task, with a "Done when" checklist.
6. Create the repo with a clean first commit (README, `.gitignore`, docs). Use the GitHub
   **no-reply email** set repo-locally if the repo is public.

**Done when:** you know exactly what to do in the next session.
**Output here:** [task-breakdown.md](planning/task-breakdown.md), GitHub board.

---

## Phase 5: Build. Milestone M0, Foundations

The goal of M0: an empty but production-shaped app (both apps run, tests and CI work,
deployed). No features yet.

### Step 5.1 (T01): Monorepo init ✅

1. `corepack enable pnpm`, then a root `package.json` with `"private": true`,
   `"packageManager": "pnpm@<version>"` and `engines.node`.
2. `pnpm-workspace.yaml` listing `apps/*` and `packages/*`.
3. `pnpm add -D turbo -w` and `turbo.json` tasks: `build` (`dependsOn: ["^build"]`,
   `outputs`), `lint`, `typecheck`, `test`, `dev` (`cache: false`, `persistent: true`).
4. Root scripts that call `turbo run <task>`.
5. `.nvmrc`, `.editorconfig`, `.gitignore`.

**Done when:** `pnpm lint` runs through Turbo with no errors.
**Trap:** after moving docs, check every markdown link (a small shell loop does it).

### Step 5.2 (T02): Shared config package ✅

1. `packages/config` exporting `tsconfig.base.json`, an ESLint flat config and a
   Prettier config. Leave `module` / `moduleResolution` to each app.
2. Strict TypeScript + `noUncheckedIndexedAccess`; ESLint: typescript-eslint strict,
   no `any`, sorted imports, no import cycles, Prettier config last.
3. Root `prettier.config.mjs` re-exports it; `format` / `format:check` scripts.
4. Prettier ignores hand-written docs (`docs/`, `*.md`) to avoid noisy diffs.

**Done when:** a throwaway file with an `any` and bad imports fails lint.
**Trap:** the newest ESLint / TypeScript may not be supported by plugins yet. Run
`pnpm peers check` and pin (here: ESLint 9, TS 5.9).

### Step 5.3 (T03): Local services with Docker Compose ✅

1. `docker-compose.yml`: Postgres (named volume, healthcheck, init script that creates a
   second `*_test` database), an S3 stand-in plus a one-shot setup job (bucket + CORS),
   and an email catcher (Mailpit).
2. `services:up` / `services:down` scripts; a table of ports and logins in the README.

**Done when:** a wipe and restart (`docker compose down -v`, then `up`) gives both
databases, the bucket and the inbox.
**Traps:**
- Pull every image early: free images can disappear (MinIO's did, so we used RustFS).
- Test the one feature you rely on (here: presigned POST with a size limit), not just "it starts".
- Check host ports are free first (`nc -z localhost 5432`); we moved Postgres to 5433.

### Step 5.4 (T04): API scaffold (NestJS) ✅

1. `pnpm dlx @nestjs/cli new api --directory apps/api --package-manager pnpm --skip-git --skip-install --strict`.
2. **Read what it generated** and remove what the design didn't ask for (here: built-in
   telemetry, oxlint, a deploy tool). Point lint and tsconfig at the shared config.
3. One `configureApp(app)` function for global settings (`/api` prefix, helmet,
   cookie-parser, `ValidationPipe` with `whitelist` + `forbidNonWhitelisted` +
   `transform`). Both `main.ts` and the tests call it.
4. Env validation at start-up (Zod schema); `.env.example` matching the Docker services.
5. Structured logs (pino) with credentials redacted.
6. `GET /api/health` (no database call) + an e2e test.

**Done when:** the app starts, `/api/health` returns `{ "status": "ok" }`, and a bad env
value stops start-up with a clear message.
**Traps:**
- Never `import type` an injected class: Nest's DI needs the real import. Turn off
  `consistent-type-imports` for the API.
- Allow empty decorated classes (Nest modules) in ESLint.
- Another local app may already own your port (a Firebase emulator had 4000).

### Step 5.5 (T05): Database schema and first migration ✅

1. Translate the data dictionary into `schema.prisma`: PascalCase models, camelCase
   fields, snake_case tables/columns via `@@map` / `@map`, uuid ids, explicit `onDelete`,
   a comment on every index saying which query it serves.
2. `prisma.config.ts` holds the connection URL (Prisma 7); migrations use the direct URL.
3. `prisma migrate dev --create-only --name init` → add what the schema can't express
   (CHECK constraints) by hand → `prisma migrate dev`.
4. Drift check: run `migrate dev --create-only` again and expect an empty migration.
5. A `PrismaService` provider (Prisma 7 needs a driver adapter, here `@prisma/adapter-pg`)
   in a global module; generate the client on install (`postinstall`).

**Done when:** all tables exist, the CHECKs are in place, and there's no drift.
**Traps:**
- CLI and client versions must match (npm's "latest" tags differed).
- pnpm 12 blocks install scripts: approve only the ones you need (Prisma's), deny the rest.
- Add indexes on foreign keys: Postgres doesn't create them.

### Step 5.6 (T06): Error format, validation, pagination, API docs ✅

1. `AppException(status, code, message, details)` + one list of error codes.
2. A global filter: every error → `{ statusCode, code, message, details }`; ORM errors
   mapped (unique → 409, not found → 404); unknown errors → generic 500, details only in logs.
3. Validation → `422 VALIDATION_FAILED` with per-field details; trim body strings.
4. `PageQueryDto` (`page`, `pageSize`, max 100) and `Page<T>`.
5. Swagger at `/api/docs` (not in production) and a script that writes `openapi.json`.

**Done when:** e2e tests prove the error shapes, unknown fields are rejected and page size is capped.

### Step 5.7 (T07): Web scaffold (Next.js) ✅

1. `pnpm dlx create-next-app@latest web --ts --tailwind --app --src-dir --use-pnpm --skip-install --no-eslint --disable-git --yes`.
2. Delete any nested `pnpm-workspace.yaml` it creates (merge its settings into the root one).
3. Shared tsconfig + ESLint, plus Next and React Hooks rules.
4. shadcn/ui init; a client `Providers` component (TanStack Query, toasts) in the root layout.
5. Route shells: public pages, the signed-in area(s), `not-found`, `error`.

**Done when:** `pnpm build` passes and every shell renders.
**Traps:** read the framework's bundled docs first (`node_modules/next/dist/docs`); Next 16
renamed `middleware.ts` to `proxy.ts`.

### Step 5.8 (T08): Typed API client ✅

1. A package that runs `openapi-typescript` on `openapi.json` and wraps `openapi-fetch`
   (`credentials: 'include'`).
2. A root `api:client` script that regenerates the document and the types.
3. Web: one `lib/api.ts` (same origin in the browser, `API_URL` on the server) and a
   rewrite `/api/*` → the API, so cookies are first-party.

**Done when:** `<web>/api/health` reaches the API through the rewrite.
**Trap:** Next reads `rewrites()` at **build** time: the hosting build needs `API_URL`.

### Step 5.9 (T09): Continuous integration ✅

1. One workflow on push to `main` and on PRs: frozen install → format check → lint →
   typecheck → migrations on a Postgres service → unit tests → e2e tests → build →
   "generated client is up to date" (`git diff --exit-code`).
2. Put every env var the API validates in the workflow (test values only).
3. Dependabot (monthly, grouped) and a PR template with the review checklist.

**Done when:** the first run on GitHub is green.
**Traps:**
- Run the exact CI steps locally before pushing.
- Dependabot opens many PRs at once: don't merge major bumps blindly (check peer support).

### Step 5.10 (T10): API test setup ✅

1. E2e tests always point at the `*_test` database (a vitest `setupFiles` entry sets the URL).
2. Migrate the test database once per run (`globalSetup`); run files one at a time.
3. Helpers: `createTestApp()` (same setup as production), `truncateAll()` that **refuses
   any database not named `*_test`**, and factories with overrides and unique counters.
4. Tests that prove the database rules (unique, partial unique, CHECKs).

**Done when:** e2e tests pass locally and in CI and leave the dev database untouched.

### Step 5.11 (T11): Deploy the API ✅

1. **Dockerfile** (multi-stage): build the workspace, then `pnpm deploy --prod --legacy
   --ignore-scripts /out` for a self-contained folder; the runtime stage copies only that,
   runs as a non-root user and listens on `$PORT`. Build and run it locally first.
2. **Database:** Neon project in the same region family as the API; keep two strings,
   **pooled** (the app) and **direct** (migrations).
3. **One-time cloud setup as an idempotent script** (`infra/gcp-setup.sh`): project +
   billing, APIs, image registry, two service accounts (deployer, runtime), keyless GitHub
   login (Workload Identity Federation limited to the repo), secrets read from the
   terminal, budget alert.
4. **GitHub:** repository variables for the IDs, one secret for the migration URL.
5. **Deploy workflow** after green CI on `main`: migrate → build → push → deploy
   (min 0 / max 2) → smoke test. Skip it while the variables aren't set.

**Done when:** the smoke test passes and `<api-url>/api/health` returns ok from the internet.
**Traps:**
- `pnpm deploy` runs your `postinstall` (e.g. `prisma generate`) without dev tools: use `--ignore-scripts`.
- A brand-new GCP project can deny permissions for a minute: wait and re-run.
- Check the billing account is **open** (`gcloud billing accounts list`).
- Required env vars for services you haven't built yet need placeholders, or start-up fails.

### Step 5.12 (T12): Deploy the web app ✅

1. Add Firebase to the **same** GCP project as the API (`firebase projects:addfirebase <id>`).
2. Commit `apps/web/apphosting.yaml`: `API_URL` with availability **BUILD and RUNTIME**
   (rewrites are read at build time), `runConfig` min 0 / max 2. Leave the console's
   environment and secrets fields empty: the file is the source of truth.
3. Add a warm-up ping on the landing page (`fetch('/api/health')`) for scale-to-zero backends.
4. In the console: App Hosting → create backend, same region as the API, connect GitHub
   (install the app on **this repo only**), root directory `apps/web`, branch `main`,
   automatic rollouts on, **Finish and Deploy**.
5. Put the site URL into the API's `WEB_URL` and redeploy the API.

**Done when:** the site loads and `<site>/api/health` returns the API's response.
**Notes:** App Hosting built the pnpm monorepo (workspace package outside the root dir)
with no extra settings. The GitHub token warning about "bot accounts" matters for
teams, not for a solo project.

**M0 complete:** both apps deployed, CI and automatic deploys on every push to `main`.

---

## Milestone M1: Accounts and sign-in 🔜

From here on, every task is one branch → PR → green CI → squash merge.

### Step 5.13 (T13): Hashing and token utilities ✅

1. Write the unit tests first, then pure functions with no framework or database code.
2. **Passwords:** argon2id (19 MiB, 2 iterations, parallelism 1). Verifying returns false for a malformed hash.
3. **Tokens** (sessions, email links): 32 random bytes as base64url; store only the SHA-256 hash.
4. **Constant-time compare** for places where your own code compares two secrets.

**Done when:** the tests cover wrong passwords, malformed hashes, unique tokens and unequal lengths.
**Traps:**
- `timingSafeEqual` throws on different lengths: check the byte length first.
- `Algorithm` in `@node-rs/argon2` is a const enum, which `isolatedModules` can't import: rely on the default and test for the `$argon2id$` prefix.
- Untracking a file with `git rm --cached` still deletes it from disk when you next switch to and pull a branch that tracked it: keep a copy first.

### Step 5.14 (T14): Mail module and email templates ✅

1. **Contract:** an abstract class `MailSender` with one `send` method. Features never import the mail library.
2. **Adapter:** `SmtpMailSender` (Nodemailer). TLS only on port 465, login only when both user and password are set, 10-second timeouts.
3. **`NotificationsService`:** builds the link from `WEB_URL`, picks the template, and logs a failure without throwing.
4. **Templates:** HTML plus plain text, with every value escaped.
5. **Tests:** a mocked transport for unit tests, and an e2e test that sends to Mailpit and reads the email back (Mailpit is also a CI service).
6. **Production:** a Gmail account with 2-Step Verification and an app password, stored by `infra/mail-secrets.sh` before the deploy that needs it.

**Done when:** both emails show up correctly in Mailpit and all three mail secrets exist.
**Traps:**
- Nodemailer's default timeouts are minutes long: a stuck mail server would hang the request.
- Never log the link or token, and keep the sender address out of a public repo.
- Force the test environment to Mailpit, so tests can't email real people.

### Step 5.15 (T15): Sign-up endpoint ✅

1. **DTO** with length limits (maximum password length too: hashing a huge one is expensive).
2. **Service order:** hash the password → one transaction (user, agency, Owner membership, token hash) → email after the commit → return only the email.
3. **Duplicate email:** let the unique index decide and turn that one database error into `409 EMAIL_TAKEN`.
4. **Rate limit** on any public endpoint that sends email, before it goes live.
5. Regenerate the typed API client.

**Done when:** tests cover rollback, two simultaneous sign-ups, a failing mail server, 409, 422 and 429.
**Traps:**
- Checking "is this email free?" before inserting isn't enough: two requests can both pass.
- With a Prisma 7 driver adapter, the broken index is in `meta.driverAdapterError.cause.constraint.index`, not `meta.target`.
- Don't trim passwords in a global "trim strings" pipe.

### Step 5.16 (T16): Verify email and re-send the link ✅

1. **Verify:** hash the token, then find and mark it used in **one** update (right type, unused, not expired). In the same transaction, mark the user verified.
2. **One error** (`410 TOKEN_INVALID`) for unknown, used and expired links.
3. **Re-send:** same `202` in every case; cancel older links; at most one email per account per minute.
4. **Lock per user** while re-sending (`pg_advisory_xact_lock`), so simultaneous requests can't all pass the one-minute check.
5. Regenerate the typed API client.

**Done when:** tests cover second use, simultaneous uses, expired, wrong-type and cancelled links, the cooldown and 429.
**Traps:**
- "Read, check, then mark used" lets two clicks both succeed.
- A concurrency test can pass without testing anything: the requests may not overlap. Open the database connections first, send about 10 at once, then remove the protection and check that the test fails.
- Filter by token type, or a password-reset link could verify an email.

---

## Later milestones ⬜

Sections are added as each one is built:

- **M1 Accounts and sign-in (rest):** login, refresh rotation, reset, tenant + roles guards, rate limits, auth pages.
- **M2 Workspace, team and clients:** storage (presigned uploads), workspace settings, client companies, invites, members.
- **M3 Projects** · **M4 Updates, files and approvals** · **M5 Dashboards and demo** ·
  **M6 Billing and plan limits** · **M7 Launch polish**.
