# Hand-code-first learning guide

How to use the Agency Client Portal build to learn the concepts in the **Full-Stack Engineer: SE to SSE Learning Guide**. For every task on the board (T01–T66) it lists which concepts the task exercises, which module of the SSE guide covers them, and how much of it you should write yourself before AI helps.

Last updated: 2026-12-20 · Current position: M0, T03 done, T04 next.

---

## 1. How to use this guide

Every task gets one of three levels:

| Level | What it means | AI's role |
| --- | --- | --- |
| **Hand-code** | You write the core logic yourself, from the docs and the design pack | Hints only after 30 min stuck, then a review of your finished code |
| **Pair** | You write the important part (named in the task row), AI does the rest | Writes boilerplate around your core; you review every line |
| **Delegate** | Low learning value or you already know it | Writes it; you still read the diff and can explain each file |

The loop for a Hand-code or Pair item (same rules as the SSE guide):

1. Read the concept resource listed in the SSE guide module.
2. Write the failing tests first (the task's 403 / 404 / 422 / happy-path tests are a good start).
3. Write the code without AI. Stuck for 30 minutes? Ask for a hint, never the solution.
4. Ask AI to review: "find bugs, security holes and missing edge cases; don't rewrite it".
5. Fix the findings yourself, then write a three-line note: what it is, when to use it, one pitfall.
6. Tick the concept in section 6 and mark the module progress in the SSE guide.

Two habits that make this work:

- **Use `apps/api/src/playground/` for katas.** Before a Hand-code task, prove the concept there in isolation (a token bucket, a race on a counter, a refresh-token rotation). Then build the real thing.
- **Put the level in the GitHub issue.** Add a line `Learning: Hand-code (2.5 transactions)` to each issue so the board shows what to slow down on.

Note: `apps/api` runs tests on **Vitest** (see `apps/api/AGENTS.md`), while `task-breakdown.md` and `tech-stack.md` still say Jest. Decide which one you want and update the docs, so you don't learn both by accident.

---

## 2. Project in one view

- **What:** a multi-tenant SaaS where agencies post updates and files; clients see only their own projects, comment and approve.
- **Shape:** modular monolith. NestJS API (11 feature modules + shared Prisma / Config / Storage / Mail / Common), Next.js App Router web app that proxies `/api/*`, one PostgreSQL database.
- **Hard parts worth learning:** own auth (argon2id, JWT cookie, rotating refresh token with theft detection), 3-layer tenant isolation, presigned S3 uploads, "first decision is final" approvals, Stripe webhooks with idempotency, plan limits.
- **Plan:** 66 tasks in 8 milestones (M0 Foundations → M7 Launch polish).

---

## 3. Top 12 things to hand-code

If you only slow down for a few tasks, make it these. They are the ones interviewers ask about and the ones AI most often gets subtly wrong.

| # | What | Task | SSE module | Why it matters |
| --- | --- | --- | --- | --- |
| 1 | Refresh-token rotation + reuse (theft) detection, including two refreshes racing | T18 | 2.6 Authentication, 1.3 Concurrency | Security + concurrency in one place |
| 2 | TenantGuard + Prisma extension that injects `agencyId` | T20 | 2.6 Authorisation, 3.3 Architecture | Broken access control is OWASP #1 |
| 3 | Cross-tenant e2e tests (agency B gets 404 on agency A's IDs) | T20 onward | 2.6 Authorisation, 2.7 Integration tests | Proves isolation instead of hoping |
| 4 | Approval decision: first decision wins under concurrent clicks | T42 | 2.5 Transactions and isolation | Classic lost-update problem |
| 5 | Plan limit check that can't be beaten by two parallel creates | T57 | 2.5 Transactions, 1.3 Concurrency | Check-then-act race |
| 6 | Stripe webhook: signature check, raw body, `StripeEvent` idempotency | T59 | 3.1 Idempotency, 2.6 Security | At-least-once delivery |
| 7 | Sign-up in one transaction (user + agency + membership + token) | T15 | 2.5 Transactions | Atomicity |
| 8 | Presigned POST with size/type conditions + confirm step | T25, T40 | 2.4 Files and background jobs | Direct-to-storage uploads |
| 9 | Web API client: 401 → one shared refresh → retry queued requests | T23 | 1.3 Event loops (promises), 2.4 Contracts | Single-flight async pattern |
| 10 | Exception filter + `AppException` + error codes | T06 | 1.1 Error handling | One error format end to end |
| 11 | Projects list query: filters, pagination, "assigned first", indexes checked with EXPLAIN | T35 | 1.8 SQL, indexes, ORMs | N+1 and slow-query skills |
| 12 | Threat model + security pass | T63 | 3.5 Threat modelling | Senior-level thinking |

---

## 4. Task-by-task map

Columns: **Concepts** in this task · **SSE module** · **Level** · **Do by hand** (the part you write yourself; AI may do the rest).

### M0 Foundations (T01–T03 done)

| Task | Concepts | SSE module | Level | Do by hand |
| --- | --- | --- | --- | --- |
| T01–T03 | Monorepo, lockfiles, semver, containers | 1.4 Builds, 2.8 Containers, 3.3 Monorepos | Done | Review: explain every line of `turbo.json`, `pnpm-workspace.yaml` and `docker-compose.yml` without notes |
| T04 Nest scaffold | DI and modules, request pipeline (middleware → guards → pipes → interceptors → filters), twelve-factor config, structured logs | 1.1 Design patterns (DI), 2.8 Config, 2.8 Logs | Pair | Env validation schema (fail fast on bad config); global `ValidationPipe` options and why `whitelist` + `forbidNonWhitelisted`; a request-ID in every log line |
| T05 Prisma schema | Normalisation, keys, constraints, enums, partial and composite indexes, snake_case mapping, migrations | 1.8 Data modelling, 1.8 Indexes, 2.5 Safe migrations | Hand-code | Write all 14 models from `data-dictionary.md` yourself. For each index, write one line on which query it serves |
| T06 Common blocks | Exceptions vs result values, one error format (RFC 9457 style), pagination | 1.1 Error handling, 2.4 REST design | Hand-code | `AppException`, the global filter (Prisma `P2002` → 409, validation → 422 with `details`), `Page<T>` DTO. Delegate the Swagger wiring |
| T07 Next.js scaffold | Server vs client components, layouts, providers, hydration | 2.1 Rendering strategies, 2.1 Component design | Pair | Decide and write down which shells are server components and why; write the providers file. Delegate shadcn/ui init |
| T08 API client | OpenAPI contract, generated client, BFF / proxy | 2.4 Frontend-backend contracts | Pair | The `lib/api.ts` wrapper and the `/api` rewrite; explain why cookies need the same-origin proxy (ADR-003) |
| T09 CI | Pipelines, caching, service containers | 2.8 CI/CD, 3.5 Supply chain | Pair | Write the workflow YAML yourself; let AI review caching and Dependabot config |
| T10 Test setup | Integration tests on a real DB, test data, fast resets | 2.7 Integration tests, 1.7 Unit testing | Hand-code | Truncate helper and the first factory; make tests independent of run order |
| T11 Deploy API | Multi-stage images, IAM least privilege, secrets, cost control | 2.8 Containers, 2.8 Cloud, 2.6 Secrets | Pair | Dockerfile (multi-stage, non-root user, small image). AI can help with `gcloud` commands |
| T12 Deploy web | Hosting, rewrites, cold starts | 2.8 Cloud | Delegate | Read and explain the rewrite config |

### M1 Accounts and sign-in

| Task | Concepts | SSE module | Level | Do by hand |
| --- | --- | --- | --- | --- |
| T13 Hashing utils | Password hashing (argon2id), SHA-256 for tokens, CSPRNG, constant-time compare | 2.6 Authentication | Hand-code | All of it, test-first (TDD fits well: 1.7) |
| T14 Mail module | Adapter pattern (Mailpit / Gmail / later Resend), templates | 1.1 Design patterns | Pair | The `MailSender` interface and adapter; delegate templates |
| T15 Sign-up | Transactions and atomicity, unique constraints, avoiding user enumeration | 2.5 Transactions, 2.6 Authentication | Hand-code | The `$transaction` and the email-after-commit order. Ask yourself: what happens if the email send fails? |
| T16 Verify email | Single-use expiring tokens, stored as hashes | 2.6 Authentication | Hand-code | Token lookup by hash, expiry, mark used, `410 TOKEN_INVALID` |
| T17 Login | Sessions vs JWT, cookie flags (`httpOnly`, `Secure`, `SameSite`, `Path`), guards, custom decorators | 2.6 Authentication, 1.1 Design patterns (decorator) | Hand-code | `AuthGuard`, `@Public()`, `@CurrentUser()`, cookie setting |
| T18 Refresh + logout | Token rotation, reuse detection, revoking all sessions, race between two tabs refreshing | 2.6 Authentication, 1.3 Concurrency, 2.5 Locking | Hand-code | Whole flow. Kata first: fire two refresh calls with the same token at once in a test and decide what must happen |
| T19 Forgot / reset | Enumeration-safe responses, revoke all sessions on reset | 2.6 Authentication | Hand-code | Reset flow and the "always 202" response |
| T20 Tenant + roles | Multi-tenant isolation, RBAC, ownership checks, Prisma client extensions | 2.6 Authorisation, 3.3 Architecture styles | Hand-code | TenantGuard, RolesGuard, `@Roles()`, the Prisma extension and the first cross-tenant tests |
| T21 Rate limits | Token bucket vs sliding window, per-IP vs per-user | 3.1 Rate limiting | Pair | Kata: hand-code a token bucket in `playground/`. Then use `@nestjs/throttler` for the real thing |
| T22 Sign-up pages | Controlled forms, Zod schemas, server errors mapped to fields, accessible errors | 2.1 Forms and validation, 2.3 Accessibility | Pair | Mapping `422 details` to form fields; labels and error announcements. Delegate the page layout |
| T23 Login pages + refresh | Promise queues, single-flight refresh, retry once | 1.3 Event loops, 2.4 Contracts | Hand-code | The 401 → refresh → retry wrapper so ten parallel 401s cause one refresh |
| T24 Middleware | Edge middleware, redirects by session and role | 2.1 Rendering strategies, 2.6 Frontend security | Pair | Redirect rules; remember the UI check is not the security check (US-10) |

### M2 Workspace, team and clients

| Task | Concepts | SSE module | Level | Do by hand |
| --- | --- | --- | --- | --- |
| T25 Storage module | Presigned POST conditions, presigned GET, object keys per tenant | 2.4 Files and background jobs, 2.6 Security | Hand-code | Policy conditions (`content-length-range`, content type) and the key format `agencyId/...` |
| T26 Workspace + logo | Upload → confirm pattern, orphan files | 2.4 Files | Pair | The confirm step (check the object exists and its size). Delegate GET/PATCH |
| T27 Settings + uploader | Reusable component design, upload progress, controlled vs uncontrolled input | 2.1 Component design | Pair | The single-file uploader component's API (props, states). Delegate the settings form |
| T28 Client companies | REST CRUD, unique-per-tenant names, mapping DB errors to 409 | 2.4 REST design, 1.8 Constraints | Pair | First CRUD by hand; later CRUDs can be delegated against your pattern |
| T29 Clients pages | Server state with TanStack Query, cache invalidation | 2.1 State management | Delegate | Review invalidation keys |
| T30 Invites | Expiring tokens, resend / cancel, preventing duplicates | 2.6 Authentication, 1.8 Constraints | Pair | Duplicate rules (`ALREADY_MEMBER`, `ALREADY_INVITED`) and token handling |
| T31 Accept invite | Transaction: user + membership + mark used + session | 2.5 Transactions | Hand-code | The transaction and what happens if the same link is clicked twice at once |
| T32 Members | Instant access removal, revoking sessions, owner-only rules | 2.6 Authorisation | Hand-code | "Remove anyone except yourself" and session revocation |
| T33–T34 Team / invite pages | Dialogs, focus management, tables | 2.3 Accessibility | Delegate | Check the remove dialog with keyboard only |

### M3 Projects

| Task | Concepts | SSE module | Level | Do by hand |
| --- | --- | --- | --- | --- |
| T35 Projects API | Filtering, pagination, custom ordering ("assigned first"), client scoping, N+1, indexes | 1.8 SQL, 1.8 Indexes, 1.8 ORMs | Hand-code | The list query. Turn on Prisma query logging, count queries per request, run `EXPLAIN ANALYZE` on the list with 10k seeded rows |
| T36 Archive + assignees | State rules (archived = read-only), replacing a set (`PUT /assignees`) | 2.4 REST design, 3.3 Domain rules | Pair | The `PROJECT_ARCHIVED` write block as one reusable check |
| T37 Projects list page | URL state for filters, server state | 2.1 State management | Hand-code | Filters in URL search params, data in TanStack Query, no global store |
| T38 Project form | Shared validation, owner-only fields | 2.1 Forms | Delegate | Review |
| T39 Project page shell | Layouts, tabs, server vs client parts | 2.1 Rendering strategies | Delegate | Review |

### M4 Updates, files and approvals

| Task | Concepts | SSE module | Level | Do by hand |
| --- | --- | --- | --- | --- |
| T40 Files API | Authorised downloads, `Content-Disposition`, client sees attached files only | 2.4 Files, 2.6 Authorisation | Pair | Who-can-see-which-file rules and their tests |
| T41 Updates API | Attaching files atomically, edit only while pending | 2.5 Transactions | Pair | `fileIds` ownership check (all files belong to this project and agency) |
| T42 Decision | Lost updates, conditional update vs `SELECT ... FOR UPDATE` vs version column | 2.5 Transactions and isolation | Hand-code | Kata: two clients approve the same update at the same instant; make exactly one win (`updateMany where approvalStatus = PENDING` and check the count) |
| T43 Comments | Simple CRUD with scoping | 2.4 REST | Delegate | Check client-scoping tests exist |
| T44 Notifications | Side effects after commit, failure handling, why an outbox exists | 3.1 Queues and events, 3.2 Reliable messaging | Pair | The "after commit" hook. Write a short note on what the outbox pattern would add and why the MVP skips it |
| T45 Multi-file uploader | Concurrency limit, progress events, per-file errors, retries | 1.3 Concurrency (async), Stage 1 mini project | Hand-code | Upload queue with max 3 in parallel and per-file retry. This is the Stage 1 downloader idea in the browser |
| T46–T47 Update pages + feed | Optimistic updates, cache invalidation | 2.1 Forms and validation, 2.1 State management | Pair | Optimistic comment insert with rollback on error |
| T48 Files tab + preview | Safe previews, XSS through files, CSP | 2.6 Frontend security | Pair | Which types preview inline and why the rest download |
| T49 Client review page | Accessible dialog, focus trap, keyboard flow | 2.3 Accessibility | Pair | Test the approve / request-changes flow with keyboard and a screen reader |

### M5 Dashboards and demo

| Task | Concepts | SSE module | Level | Do by hand |
| --- | --- | --- | --- | --- |
| T50 Dashboard API | Aggregates, `GROUP BY`, `UNION` for the derived activity feed, query cost | 1.8 SQL fluency, 1.8 Indexes | Hand-code | Write the activity-feed query in raw SQL first, then port it to Prisma (or keep `$queryRaw`) |
| T51–T52 Dashboards | Layout, loading / empty states | 2.1 Component design, 1.6 CSS layout | Delegate | Review |
| T53 Demo seed | Test data generation | 2.7 Integration tests | Delegate | Review |
| T54 Demo login + reset | Machine-to-machine auth (OIDC token check), idempotent jobs | 3.1 Idempotency, 2.6 Authentication | Pair | The OIDC guard on `/internal/demo/reset`; make reset safe to run twice |
| T55 Scheduler + picker | Cron in a scale-to-zero world | 2.8 Cloud | Delegate | Read ADR-011 again and explain it |
| T56 Responsive pass | Flexbox, grid, breakpoints | 1.6 CSS layout | Pair | Do one complex page (agency dashboard) without help; delegate the rest |

### M6 Billing and plan limits

| Task | Concepts | SSE module | Level | Do by hand |
| --- | --- | --- | --- | --- |
| T57 Plan limits | Check-then-act race, row lock or advisory lock on the agency | 2.5 Transactions, 1.3 Concurrency | Hand-code | Kata: 20 parallel "create project" calls on a Free agency must create exactly 2 |
| T58 Checkout / portal | Third-party SDK integration | 2.4 APIs | Delegate | Review |
| T59 Webhook | Signature verification, raw body, idempotency table, out-of-order events | 3.1 Idempotency, 2.6 Security | Hand-code | All of it. Test by replaying the same event twice with the Stripe CLI |
| T60–T61 Billing UI | Error-driven UI (`PLAN_LIMIT_REACHED`) | 2.1 State management | Delegate | Review |

### M7 Launch polish

| Task | Concepts | SSE module | Level | Do by hand |
| --- | --- | --- | --- | --- |
| T62 Playwright e2e | Critical journeys, stable selectors, flaky-test control | 2.7 End-to-end tests | Pair | The first journey (onboarding) by hand; delegate the other two |
| T63 Security pass | STRIDE threat model, CSRF, headers, log redaction, cross-tenant audit | 3.5 Threat modelling, 2.6 OWASP Top 10 | Hand-code | Write the threat model yourself; turn the top 5 risks into issues |
| T64 UX pass | Accessibility audit (axe, keyboard, screen reader), states | 2.3 Accessibility | Pair | The audit; delegate the fixes you understand |
| T65 README | Writing for clients and reviewers | Senior behaviours: making work visible | Pair | Write the pitch yourself |
| T66 Docs sync | Keeping ADRs true | Senior behaviours: ADRs | Pair | Update any ADR that changed during the build |

---

## 5. Concepts that repeat across the build

| Concept | Where it shows up | SSE module |
| --- | --- | --- |
| Tenant isolation and role checks | Every API task; the 404 rule | 2.6 Authorisation |
| Transactions | T15, T31, T41, T42, T57, T59 | 2.5 Transactions |
| Single-use, expiring, hashed tokens | Verify, reset, invite, refresh | 2.6 Authentication |
| One error format, mapped to the UI | T06, T22, T61 | 1.1 Error handling |
| Test pyramid per task (happy, 403, 404, 422) | Every API task | 1.7, 2.7 |
| Server state vs URL state vs local state | Every web page | 2.1 State management |
| Direct uploads with presigned URLs | Logo, project files | 2.4 Files |
| Idempotency | Webhooks, demo reset, accept invite | 3.1 Idempotency |
| Side effects after commit | Emails, notifications | 3.2 Reliable messaging |
| Accessibility basics | Every form and dialog | 2.3 Accessibility |
| Senior behaviours | ADRs (done), design docs, PR self-review, estimates vs actuals | Track: Senior behaviours |

Senior-behaviour habits for this project:

- **Estimates:** the board already has estimates. Record the actual hours on each issue when you close it and compare once per milestone.
- **PR self-review:** open a PR for every task, even working alone, and review your own diff with the PR checklist in `coding-conventions.md` before merging.
- **Brag document:** after each milestone demo, add one line (what you built, what you learned).

---

## 6. Concept checklist

Tick when you can explain the concept without notes and it is in the code.

**Stage 1**
- [ ] Error handling: global filter and one error format (T06)
- [ ] Data modelling and indexes from a data dictionary (T05)
- [ ] Integration tests against a real database (T10)
- [ ] Async concurrency limit with retries (T45)
- [ ] Race condition reproduced and fixed in Node (T18, T42 or T57)
- [ ] N+1 found and fixed with query logging; slow query fixed with EXPLAIN (T35)
- [ ] CSS layout for a responsive dashboard (T56)

**Stage 2**
- [ ] Password hashing, JWT cookie, refresh rotation and reuse detection (T13–T18)
- [ ] Multi-tenant authorisation with cross-tenant tests (T20)
- [ ] Transactions and lost-update prevention (T15, T42, T57)
- [ ] Presigned uploads (T25, T40)
- [ ] OpenAPI-generated client and same-origin proxy (T08)
- [ ] URL state + server state on the frontend (T37)
- [ ] Forms with server errors mapped to fields (T22)
- [ ] Accessible dialogs and forms (T49, T64)
- [ ] Multi-stage Docker image and CI pipeline (T09, T11)
- [ ] End-to-end tests for the main journeys (T62)

**Stage 3**
- [ ] Rate limiting: token bucket kata (T21)
- [ ] Webhook idempotency (T59)
- [ ] After-commit side effects; can explain the outbox (T44)
- [ ] Threat model with top risks turned into issues (T63)
- [ ] Modular monolith boundaries: can explain why not microservices (ADR-001)
