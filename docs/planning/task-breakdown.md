# Phase 4: Task breakdown

Every user story (US-01 to US-26) is split into tasks of **2–4 hours** (one evening each), grouped into **8 milestones** that each end with a demo you can show or post about.
There are **no calendar dates**: work happens whenever there's free time, so milestones are done **in order** and tasks inside a milestone are listed in the order to do them.

**Columns:**
- **Est.** is the honest estimate in hours. **+50%** is the planning number (estimate × 1.5).
- **Area:** `infra` (setup, CI, deploy) · `api` (NestJS) · `web` (Next.js) · `docs`.
- **Size label:** **S** ≤ 2 h · **M** 3 h · **L** 4 h.
- Every API task includes its tests: happy path, wrong role (403), other agency (404) and invalid input (422), as the [coding conventions](../design/07-conventions/coding-conventions.md) require.

## Overview

| # | Milestone | Demo at the end | Tasks | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| M0 | Foundations | Live web URL calling the live API `/health` | 12 | 40 h | 60 h |
| M1 | Accounts and sign-in | Sign up → verification email → log in / out → reset password | 12 | 40 h | 60 h |
| M2 | Workspace, team and clients | Owner adds a logo, invites staff and a client; the client logs into an empty portal | 10 | 35 h | 53 h |
| M3 | Projects | Agency creates projects; a client sees only their company's projects | 5 | 19 h | 29 h |
| M4 | Updates, files and approvals | Full loop: staff posts an update with files → client gets an email → approves or requests changes | 10 | 34 h | 51 h |
| M5 | Dashboards and demo | **Public one-click demo**, the first launch post | 7 | 26 h | 39 h |
| M6 | Billing and plan limits | Hit the Free limit → upgrade with a Stripe test card → limit removed | 5 | 16 h | 24 h |
| M7 | Launch polish | README with screenshots, e2e tests green, the repo ready to show clients | 5 | 17 h | 26 h |
| | **Total** | | **66** | **227 h** | **341 h** |

**Rough duration at your own pace (using the +50% figure):** about 34 weeks at 10 h a week, about 23 weeks at 15 h a week, or about 17 weeks at 20 h a week.
If that's too long, the easiest cuts are **M6 billing** (the simplest version: plan limits only, with a "contact us" upgrade) and the **logo upload** in M2.

---

## M0: Foundations
*Demo: the deployed landing page calls the deployed API and shows "API: ok".*

| ID | Task | Area | Size | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| T01 | Monorepo init: git, pnpm workspaces, Turborepo, `.nvmrc`, `.editorconfig`, `.gitignore`, move planning docs to `docs/planning/`, README stub | infra | M | 3 | 4.5 |
| T02 | `@agency/config` package: shared tsconfig, ESLint flat config, Prettier; root `lint` / `typecheck` scripts | infra | M | 3 | 4.5 |
| T03 | `docker-compose.yml`: Postgres (+ `test` database), RustFS + bucket/CORS setup, Mailpit; `services:up/down` scripts | infra | M | 3 | 4.5 |
| T04 | NestJS scaffold: `main.ts` (`/api` prefix, helmet, cookie-parser, global ValidationPipe), ConfigModule + env validation, pino logging, `GET /health` | api | L | 4 | 6 |
| T05 | Prisma: `schema.prisma` for all 14 tables from the data dictionary (snake_case mapping, enums, indexes), first migration | api | L | 4 | 6 |
| T06 | Common building blocks: `AppException`, error codes, exception filter, pagination DTO, Swagger at `/api/docs` writing `openapi.json` | api | M | 3 | 4.5 |
| T07 | Next.js scaffold: App Router, Tailwind, shadcn/ui init, root providers (TanStack Query, toasts), public / `app` / `portal` layout shells | web | L | 4 | 6 |
| T08 | `@agency/api-client`: openapi-typescript + openapi-fetch wrapper, `pnpm api:client`, `lib/api.ts`, `/api` rewrite in `next.config.ts` | web | M | 3 | 4.5 |
| T09 | CI: GitHub Actions (lint, typecheck, test, build with a Postgres service), Dependabot, PR template | infra | M | 3 | 4.5 |
| T10 | API test setup: Vitest e2e with the test database, truncate helper, factories skeleton, first `/health` e2e test | api | M | 3 | 4.5 |
| T11 | Deploy API: GCP project, Dockerfile, Artifact Registry, Cloud Run (us-east4, min 0 / max 2), Neon database, Secret Manager, $5 budget alert, deploy workflow | infra | L | 4 | 6 |
| T12 | Deploy web: Firebase App Hosting from GitHub, `/api` rewrite to Cloud Run, landing page warm-up ping | infra | M | 3 | 4.5 |

## M1: Accounts and sign-in (F1 · US-01 to US-04, US-10, US-22)
*Demo: sign up, receive the verification email, verify, log in and out, reset the password.*

| ID | Task | Area | Size | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| T13 | Hashing and token utils (argon2id, SHA-256, random tokens) + unit tests | api | S | 2 | 3 |
| T14 | MailModule (Nodemailer → Mailpit locally, Gmail in prod) + NotificationsModule base and verify/reset templates | api | M | 3 | 4.5 |
| T15 | `POST /auth/signup` (one transaction: user + agency + owner membership, verify token, email) + tests | api | L | 4 | 6 |
| T16 | `POST /auth/verify-email`, `POST /auth/resend-verification` + tests | api | M | 3 | 4.5 |
| T17 | `POST /auth/login`: access JWT cookie + refresh token row and cookie, AuthGuard, `@Public()`, `@CurrentUser()` + tests | api | L | 4 | 6 |
| T18 | `POST /auth/refresh` (rotation + reuse detection), `POST /auth/logout` + tests | api | L | 4 | 6 |
| T19 | `POST /auth/forgot-password`, `POST /auth/reset-password` (revoke all sessions) + tests | api | M | 3 | 4.5 |
| T20 | TenantGuard, RolesGuard + `@Roles()`, TenantPrisma extension, `GET /auth/me`, `NO_WORKSPACE` + tests | api | L | 4 | 6 |
| T21 | Rate limits on auth routes (`@nestjs/throttler`) + tests | api | S | 2 | 3 |
| T22 | Web: sign up, check inbox and verify-email pages (React Hook Form + Zod, API error → form fields) | web | L | 4 | 6 |
| T23 | Web: log in, forgot and reset password pages; API client 401 → refresh → retry; log out | web | L | 4 | 6 |
| T24 | Web: `proxy.ts` (Next 16 name for middleware) redirects by session and role; `/app` and `/portal` shells with user menu | web | M | 3 | 4.5 |

## M2: Workspace, team and clients (F2, F3 · US-05 to US-11)
*Demo: the owner adds a logo, invites a staff member and a client; the client accepts and lands on an empty portal.*

| ID | Task | Area | Size | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| T25 | StorageModule: S3 client, presigned POST (size/type conditions) and GET, RustFS config + tests | api | L | 4 | 6 |
| T26 | Workspace: `GET/PATCH /workspace`, logo upload-url / confirm / delete + tests | api | M | 3 | 4.5 |
| T27 | Web: settings page + reusable single-file uploader (logo) | web | L | 4 | 6 |
| T28 | Client companies CRUD (`HAS_PROJECTS`, `NAME_TAKEN`) + tests | api | M | 3 | 4.5 |
| T29 | Web: clients list + client company page | web | L | 4 | 6 |
| T30 | Invites: create, list, resend, cancel + invite emails + tests | api | L | 4 | 6 |
| T31 | Invites: `GET /invites/by-token/:token`, `POST /invites/accept` (verified user + membership + session) + tests | api | M | 3 | 4.5 |
| T32 | Members: list, change role, remove (revoke sessions) + tests | api | M | 3 | 4.5 |
| T33 | Web: team page (invite staff, members table, pending invites, remove dialog) | web | L | 4 | 6 |
| T34 | Web: invite a client from the company page + accept-invite page | web | M | 3 | 4.5 |

## M3: Projects (F3 · US-12 to US-14)
*Demo: the agency creates and assigns projects; a client sees only their own company's projects.*

| ID | Task | Area | Size | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| T35 | Projects: create, get, update, list (filters, pagination, staff "assigned first", client scoping) + tests | api | L | 4 | 6 |
| T36 | Projects: archive / unarchive, `PROJECT_ARCHIVED` write block, `PUT /assignees` + tests | api | L | 4 | 6 |
| T37 | Web: projects list (filters, status badges, archived toggle, empty state) | web | L | 4 | 6 |
| T38 | Web: project form (create / edit, owner-only assignees, archive) | web | L | 4 | 6 |
| T39 | Web: project page shell (header, status dropdown, tabs) + read-only client project page | web | M | 3 | 4.5 |

## M4: Updates, files and approvals (F4, F5 · US-15 to US-19, US-22)
*Demo: the core workflow end to end. **Post a short screen recording.***

| ID | Task | Area | Size | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| T40 | Files: upload-url, confirm, list (client sees attached only), download-url, delete + tests | api | L | 4 | 6 |
| T41 | Updates: create (attach `fileIds`, `requestApproval`), list, get, edit (`NOT_PENDING`) + tests | api | L | 4 | 6 |
| T42 | `POST /updates/:id/decision` (approve / request changes, note rule, state checks) + tests | api | M | 3 | 4.5 |
| T43 | Comments: list + create + tests | api | S | 2 | 3 |
| T44 | Notifications: "approval needed" and "decision" emails after commit; skip for the demo agency | api | M | 3 | 4.5 |
| T45 | Web: multi-file uploader (presigned POST, progress, per-file errors) | web | L | 4 | 6 |
| T46 | Web: new update page (title, body, files, "needs approval") | web | M | 3 | 4.5 |
| T47 | Web: updates feed on the project page + update detail with comments (agency) | web | L | 4 | 6 |
| T48 | Web: files tab + preview dialog (images, PDF) | web | M | 3 | 4.5 |
| T49 | Web: client review page + approve / request-changes dialog + comments | web | L | 4 | 6 |

## M5: Dashboards and demo (F6, F7 · US-20, US-21, US-25, US-26)
*Demo: a public link where anyone can try the product in one click, the **first launch post**.*

| ID | Task | Area | Size | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| T50 | `GET /dashboard/agency` and `GET /dashboard/client` (stats, needs attention, activity) + tests | api | L | 4 | 6 |
| T51 | Web: agency dashboard (stats, tables, recent activity, setup checklist) | web | L | 4 | 6 |
| T52 | Web: client dashboard (waiting for me, projects, latest updates) | web | M | 3 | 4.5 |
| T53 | Demo seed: realistic agency, clients, projects, updates, files, comments (`pnpm db:seed`) | api | L | 4 | 6 |
| T54 | `POST /demo/login`, demo banner and restrictions, `/internal/demo/reset` with OIDC guard + unattached-file cleanup + tests | api | L | 4 | 6 |
| T55 | Cloud Scheduler nightly job + landing "Try the demo" + demo picker page | infra | M | 3 | 4.5 |
| T56 | Responsive pass: every page at 375 px | web | L | 4 | 6 |

## M6: Billing and plan limits (F7 · US-23, US-24)
*Demo: an agency hits the Free limit, upgrades with a test card and the limit disappears.*

| ID | Task | Area | Size | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| T57 | Plan limits: usage counts, `PLAN_LIMIT_REACHED` on projects / clients / unarchive, usage in `GET /workspace` + tests | api | M | 3 | 4.5 |
| T58 | Stripe test-mode setup (product, $19 price, CLI) + checkout-session and portal-session endpoints | api | M | 3 | 4.5 |
| T59 | Stripe webhook: raw body, signature check, `StripeEvent` idempotency, plan and subscription updates + tests | api | L | 4 | 6 |
| T60 | Web: billing page (plans, usage, upgrade, manage, success / cancelled states) | web | L | 4 | 6 |
| T61 | Web: plan-limit dialog (owner: upgrade; staff: ask the owner) wired to the API error | web | S | 2 | 3 |

## M7: Launch polish (US-26 + quality)
*Demo: the repo and live app are ready to share with potential clients.*

| ID | Task | Area | Size | Est. | +50% |
| --- | --- | --- | --- | --- | --- |
| T62 | Playwright e2e: onboarding, post an update, client approval (runs in CI) | web | L | 4 | 6 |
| T63 | Security pass: headers, cookies, CSRF, rate limits, log redaction; audit cross-tenant tests | api | M | 3 | 4.5 |
| T64 | UX pass: loading / empty / error states, accessibility (labels, focus, keyboard) | web | L | 4 | 6 |
| T65 | README: pitch, screenshots / GIF, architecture image, stack, run locally, links to the design pack | docs | M | 3 | 4.5 |
| T66 | Export draw.io PNGs, sync the design docs with what was built, final deploy + smoke test, make the repo public-ready | docs | M | 3 | 4.5 |

---

## Story → task coverage

| Story | Tasks |
| --- | --- |
| US-01 Sign up | T15, T22 |
| US-02 Verify email | T14, T16, T22 |
| US-03 Log in / out | T17, T18, T23, T24 |
| US-04 Reset password | T19, T23 |
| US-05 Name and logo | T25, T26, T27 |
| US-06 Invite staff | T30, T33 |
| US-07 Invite client | T30, T34 |
| US-08 Accept invite | T31, T34 |
| US-09 Manage members | T32, T33 |
| US-10 Data isolation | T20 (+ the cross-tenant tests in every API task), T63 |
| US-11 Client companies | T28, T29 |
| US-12 Projects | T35, T37, T38 |
| US-13 Status | T36, T39 |
| US-14 Assign staff | T35, T36, T38 |
| US-15 Post update | T41, T46, T47 |
| US-16 Comments | T43, T47, T49 |
| US-17 Request approval | T41, T44, T46 |
| US-18 Approve / changes | T42, T44, T49 |
| US-19 Files | T25, T40, T45, T48 |
| US-20 Agency dashboard | T50, T51 |
| US-21 Client dashboard | T50, T52 |
| US-22 Emails | T14, T15, T19, T30, T44 |
| US-23 Plans and payment | T58, T59, T60 |
| US-24 Plan limits | T57, T61 |
| US-25 Demo | T53, T54, T55 |
| US-26 Responsive | T56, T64 |

## First milestone: what to do each session
"Done" for Phase 4 means you know exactly what to work on next. Pick up the **lowest-numbered open task** in the current milestone:

| Session | Task | You'll learn / produce |
| --- | --- | --- |
| 1 | T01 Monorepo init | pnpm workspaces and Turborepo basics |
| 2 | T02 Shared config | ESLint flat config, shared tsconfig |
| 3 | T03 Docker services | Docker Compose, RustFS, Mailpit |
| 4 | T04 NestJS scaffold | Nest bootstrap, config validation (**good NestJS warm-up**) |
| 5 | T05 Prisma schema | Prisma models, relations, migrations |
| 6 | T06 Common building blocks | Exception filters, Swagger |
| 7 | T07 Next.js scaffold | App Router layouts, shadcn/ui |
| 8 | T08 API client | OpenAPI → typed client |
| 9 | T09 CI | GitHub Actions |
| 10 | T10 Test setup | Vitest e2e with a real database |
| 11 | T11 Deploy API | Docker, Cloud Run, Neon, Secret Manager |
| 12 | T12 Deploy web | Firebase App Hosting |

Not planned (out of MVP scope): the AI weekly summary, activity log, in-app notifications and search (see the Phase 2 "Not building" list).
