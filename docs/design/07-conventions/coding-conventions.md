# Coding conventions

Short rules so the code stays consistent. Most are enforced automatically by ESLint, Prettier, TypeScript and CI.

## 1. Naming

| Thing | Convention | Example |
| --- | --- | --- |
| Files and folders | `kebab-case` | `create-project.dto.ts`, `project-table.tsx` |
| NestJS files | `<name>.<type>.ts` | `projects.service.ts`, `roles.guard.ts` |
| React components | `PascalCase` name, kebab-case file | `ProjectTable` in `project-table.tsx` |
| Hooks | `useX` | `useProjects()` |
| Variables and functions | `camelCase`, verbs for functions | `createProject()`, `isArchived` |
| Booleans | `is/has/can/should` prefix | `hasLogo`, `canApprove` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_FILE_SIZE_BYTES` |
| Types, classes, enums | `PascalCase`, no `I` prefix | `ProjectSummary`, `CreateProjectDto` |
| DTOs | `<Action><Thing>Dto`, `<Thing>ResponseDto`, `List<Things>QueryDto` | `UpdateProjectDto` |
| API routes | plural nouns, kebab-case; verbs only for actions | `/client-companies`, `/projects/:id/archive` |
| JSON fields | `camelCase` | `clientCompanyId` |
| Error codes | `UPPER_SNAKE_CASE` | `PLAN_LIMIT_REACHED` |
| Env variables | `UPPER_SNAKE_CASE`; `NEXT_PUBLIC_` only for non-secret browser values | `DATABASE_URL` |
| Prisma models | `PascalCase` singular, fields `camelCase` | `model ClientCompany { clientCompanyId … }` |
| Database tables and columns | `snake_case` plural tables, `snake_case` columns, via `@@map` / `@map` | `client_companies.agency_id` |

## 2. TypeScript

- `"strict": true` everywhere, plus `noUncheckedIndexedAccess`.
- **No `any`.** Use `unknown` and narrow it.
- **No `!` non-null assertions** outside tests.
- Use `type` for shapes and unions. Use classes only where NestJS needs them (DTOs, providers).
- Make every function's return type explicit in services and hooks.
- **Imports:** the web app uses the `@/` alias (`@/features/projects/...`). The API uses relative imports, which keeps the Nest build simple.
- No default exports, except where Next.js requires them (`page.tsx`, `layout.tsx`).
- Dates are `Date` objects in code and ISO strings in JSON. Money is integer cents (`1900`).

## 3. API (NestJS) rules

1. **Controllers stay thin.** They read the input (DTO, `@CurrentUser()`, `@CurrentMembership()`), call one service method and return a response DTO.
2. **Services own the business rules:**
   - role and plan checks
   - client company checks
   - sending notifications **after** the database write
3. **Tenant safety:**
   - Tenant data is accessed only through `TenantPrisma`, which adds `agencyId` automatically.
   - Raw `PrismaService` is only used for global tables (User, AuthToken, RefreshToken, StripeEvent).
   - The `agencyId` never comes from the request.
4. **Every route is protected by default.**
   - Mark exceptions with `@Public()`.
   - Restrict roles with `@Roles('OWNER', 'STAFF')`.
5. **Errors:**
   - Throw `new AppException(ErrorCode.PLAN_LIMIT_REACHED, 403, details?)`.
   - Never return error objects by hand.
   - Never catch and ignore errors.
   - "Not yours" and "doesn't exist" both throw `NOT_FOUND`.
6. **Validation:**
   - Every body and query string has a DTO with class-validator decorators and `@ApiProperty()` for Swagger.
   - Strings get max lengths. IDs use `@IsUUID()`.
7. **Responses:**
   - Map Prisma rows to response DTOs.
   - Never return a raw database row: it could leak `passwordHash`, `tokenHash` or `storageKey`.
8. **Transactions:** use `prisma.$transaction` when one action writes several tables (for example sign-up: user + agency + membership).
9. **Logging:** use the injected logger. No `console.log`. Never log passwords, tokens, cookies or full request bodies.

## 4. Web (Next.js) rules

1. **Server Components by default.** Add `'use client'` only for interactivity: forms, dialogs, TanStack Query hooks.
2. **Data fetching:**
   - All API calls go through `@/lib/api`, the generated typed client. No hand-written `fetch` to the API.
   - Client-side data uses **TanStack Query** hooks in `features/<feature>/hooks`, with keys from `query-keys.ts`.
   - After a change, invalidate the related queries.
3. **Forms:** React Hook Form + a Zod schema in `features/<feature>/schemas.ts`. API `VALIDATION_FAILED` details are mapped back onto the form fields.
4. **UI:**
   - Use shadcn/ui components from `components/ui` and Tailwind utility classes.
   - No inline styles, and no new CSS files except `globals.css`.
5. **States:** every list and page handles **loading**, **empty** and **error** states, as in the wireframes.
6. **Role awareness:** hide actions the role can't perform (for example Billing for Staff). The API still enforces the rule.
7. **Accessibility:**
   - Use semantic HTML.
   - Every input has a label and every icon button an `aria-label`.
   - Check keyboard focus on dialogs.
8. **Responsive:** design mobile-first. Check every page at 375 px wide (US-26).

## 5. Testing

| Kind | Tool | Where | What must be covered |
| --- | --- | --- | --- |
| Unit | Vitest | next to the file, `*.spec.ts` | Service rules: plan limits, approval state changes, token expiry, role checks |
| API e2e | Vitest + Supertest, real Postgres `test` database | `apps/api/test/*.e2e-spec.ts` | Every endpoint: happy path, wrong role (403), **other agency's IDs (404)**, invalid input (422) |
| Browser e2e | Playwright | `apps/web/e2e/` | The 3 main flows: onboarding, posting an update, client approval |

- Tests use **factories** (`makeProject({ agency })`), not shared fixtures.
- Each e2e test file starts from a clean database (truncate between files).
- Write the cross-tenant test **together with** the endpoint, not later.

## 6. Git workflow

| Topic | Rule |
| --- | --- |
| Model | **Trunk-based.** `main` is always deployable; short-lived branches (1–3 days) |
| Branch names | `feat/<scope>-<short-desc>`, `fix/…`, `chore/…`, `docs/…`, `test/…` (e.g. `feat/projects-archive`) |
| Commits | **Conventional Commits:** `type(scope): summary`, imperative and lowercase, e.g. `feat(projects): add archive endpoint`, `fix(auth): revoke sessions on password reset` |
| Types | `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, `perf` |
| Pull requests | One feature or user story per PR. Use the template checklist. **CI must be green.** **Squash merge** |
| Protection | `main` is protected: no direct pushes, PR + passing CI required |
| Releases | Merging to `main` deploys: App Hosting auto-builds the web app, and GitHub Actions deploys the API after migrations |

**PR checklist** (in `.github/pull_request_template.md`):
- [ ] Linked to a user story (US-xx)
- [ ] Tenant-scoped (`TenantPrisma`) and role-checked
- [ ] DTO validation + Swagger decorators
- [ ] Tests: happy path, 403, cross-tenant 404, 422
- [ ] Loading, empty and error states in the UI
- [ ] No secrets, `console.log` or `any`
- [ ] API client regenerated if the API changed

## 7. Environments and configuration

| Environment | Where | Config source |
| --- | --- | --- |
| `local` | Your laptop + Docker Compose | `apps/*/.env` (git-ignored, copied from `.env.example`) |
| `test` | CI and local e2e | `apps/api/test/setup/env.ts` points the app at `agency_test` (override with `TEST_DATABASE_URL`); CI sets every variable in `ci.yml`. No real email or S3 |
| `production` | App Hosting + Cloud Run | Google Secret Manager → environment variables (ADR-013) |

No staging environment for the MVP. Pull requests are checked by CI only.

**API environment variables** (`apps/api/.env.example`):

```
NODE_ENV=development
PORT=4000
WEB_URL=http://localhost:3000              # used in email links
DATABASE_URL=postgresql://app:app@localhost:5433/agency
DIRECT_URL=postgresql://app:app@localhost:5433/agency   # migrations (Neon: non-pooled URL)
JWT_ACCESS_SECRET=change-me
ACCESS_TOKEN_TTL_MINUTES=15
REFRESH_TOKEN_TTL_DAYS=7
S3_REGION=us-east-1
S3_BUCKET=agency-portal-local
S3_ENDPOINT=http://localhost:9000          # empty in production (real AWS)
S3_FORCE_PATH_STYLE=true                   # local S3 stand-in only
S3_ACCESS_KEY_ID=minioadmin
S3_SECRET_ACCESS_KEY=minioadmin
SMTP_HOST=localhost                        # production: smtp.gmail.com
SMTP_PORT=1025                             # production: 465
SMTP_USER=
SMTP_PASS=                                 # production: Gmail app password
MAIL_FROM="Agency Portal <you@gmail.com>"
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...
SCHEDULER_SERVICE_ACCOUNT=                 # production: email of the Cloud Scheduler service account
DEMO_ENABLED=true
```

**Web environment variables** (`apps/web/.env.example`):

```
API_URL=http://localhost:4000              # server-side only: rewrites + server components
NEXT_PUBLIC_APP_NAME=Agency Portal
```

## 8. Formatting and linting

- **Prettier:** `singleQuote`, `trailingComma: "all"`, `printWidth: 100`, `semi: true`.
- **ESLint** (flat config, in `@agency/config`): `typescript-eslint` strict, `eslint-plugin-import` (sorted imports, no cycles), `next` rules for the web app.
- **Editor:** format on save. Recommended VS Code extensions are listed in `.vscode/extensions.json` (ESLint, Prettier, Prisma, Tailwind CSS IntelliSense, Draw.io).
- **CI** runs `lint`, `typecheck`, `test` and `build`. A failure blocks the merge.

## 9. Documentation

- A new important decision gets a new ADR in [decision-log.md](../05-decisions/decision-log.md). Don't rewrite old ADRs; mark them "Superseded".
- API changes: update the DTOs (Swagger updates itself) and, for contract changes, [api-contract.md](../06-api/api-contract.md).
- Database changes: a Prisma migration plus an update to the [data dictionary](../03-data-model/data-dictionary.md).
- After every finished step, add a line to `PROJECT-LOG.md`.
