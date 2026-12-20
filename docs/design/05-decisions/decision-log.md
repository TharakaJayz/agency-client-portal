# Decision log (ADRs)

Each entry records one decision as **Context → Decision → Why → Alternatives → Consequences**.
Status values: **Accepted** (we build it this way) or **Superseded** (replaced by a later ADR).
Free-tier limits were checked in December 2026. Recheck them before launch, because they change often.

| # | Decision | Status |
| --- | --- | --- |
| [ADR-001](#adr-001-architecture-modular-monolith) | Architecture: modular monolith | Accepted |
| [ADR-002](#adr-002-authentication-own-email--password-auth-in-nestjs) | Authentication: own email + password auth in NestJS | Accepted |
| [ADR-003](#adr-003-web--api-connection-nextjs-proxies-api) | Web ↔ API connection: Next.js proxies `/api/*` | Accepted |
| [ADR-004](#adr-004-multi-tenancy-shared-database-with-agencyid-enforced-in-3-layers) | Multi-tenancy: shared database, `agencyId`, 3 layers | Accepted |
| [ADR-005](#adr-005-authorization-role-based-owner--staff--client) | Authorization: roles (Owner / Staff / Client) | Accepted |
| [ADR-006](#adr-006-database-postgresql-on-neon) | Database: PostgreSQL on Neon | Accepted |
| [ADR-007](#adr-007-hosting-firebase-app-hosting--cloud-run-us-east) | Hosting: Firebase App Hosting + Cloud Run (US East) | Accepted |
| [ADR-008](#adr-008-file-storage-amazon-s3-with-presigned-urls) | File storage: Amazon S3 with presigned URLs | Accepted |
| [ADR-009](#adr-009-email-gmail-smtp-now-resend-later) | Email: Gmail SMTP now, Resend later | Accepted |
| [ADR-010](#adr-010-payments-stripe-checkout--customer-portal-test-mode) | Payments: Stripe Checkout + Customer Portal (test mode) | Accepted |
| [ADR-011](#adr-011-scheduled-jobs-cloud-scheduler-calls-an-internal-endpoint) | Scheduled jobs: Cloud Scheduler → internal endpoint | Accepted (replaces the in-process cron from Step 4) |
| [ADR-012](#adr-012-domain-free-firebase-url-for-now) | Domain: free Firebase URL for now | Accepted |
| [ADR-013](#adr-013-config-secrets-and-logging) | Config, secrets and logging | Accepted |
| [ADR-014](#adr-014-security-baseline) | Security baseline | Accepted |

**Summary of where everything runs**

| Piece | Local development | Production |
| --- | --- | --- |
| Web (Next.js) | `localhost:3000` | Firebase App Hosting (`<app>.web.app`) |
| API (NestJS) | `localhost:4000` | Cloud Run, us-east4 |
| Database | Postgres in Docker | Neon, AWS us-east-1 |
| Files | RustFS in Docker | Amazon S3, us-east-1 |
| Email | Mailpit in Docker (web inbox at `localhost:8025`) | Gmail SMTP |
| Payments | Stripe test mode + Stripe CLI forwarding webhooks | Stripe test mode, webhooks to Cloud Run |
| Scheduled demo reset | Run it by hand (`pnpm demo:reset`) | Cloud Scheduler, nightly |

---

## ADR-001: Architecture: modular monolith
**Context.** A single developer is building an MVP with 26 stories and low traffic.
**Decision.** One Next.js web app, one NestJS API split into feature modules, and one PostgreSQL database. Details are in [tech-stack.md](../04-architecture/tech-stack.md).
**Why.** It's simple to build, test, deploy and debug, and the modules keep clear boundaries.
**Alternatives.** Microservices (too much overhead); serverless functions (cold starts, awkward webhooks and jobs); Next.js-only full stack (a weaker backend story).
**Consequences.** One API deployment. A module could be split out later if it were ever needed.

## ADR-002: Authentication: own email + password auth in NestJS
**Context.** US-01 to US-04 and US-09 need sign-up, email verification, login and logout, password reset, and immediate loss of access when a member is removed. The user also wants to hand-code and learn auth properly.
**Decision.**
- **Passwords:** hashed with **argon2id**. Length 8–128 characters.
- **Access token:** a JWT valid for **15 minutes**, holding `sub` (the userId) only. It's sent in an `access_token` cookie with `httpOnly`, `Secure` and `SameSite=Lax` set.
- **Refresh token:** a random 256-bit value valid for **7 days**, in a `refresh_token` cookie restricted to `Path=/api/auth`. It's stored **only as a SHA-256 hash** in the `RefreshToken` table.
- **Rotation:** each refresh issues a new refresh token and revokes the old one. If a revoked token is used again, that's treated as theft, and **all** of that user's sessions are revoked.
- **Logout** revokes the current session. **Password reset** and **member removal** revoke all of the user's sessions.
- **Email verification** is required before the dashboard. Verify links last 24 hours and reset links 1 hour; both are single-use and stored hashed in `AuthToken`. Accepting an invite counts as verification.
- **Rate limits** (`@nestjs/throttler`): login 5/min per IP+email; sign-up, forgot-password and resend-verification 3/min per IP.
- **Error messages:** login failures always say "Email or password is incorrect". Forgot-password always shows the same message, whether or not the account exists.

**Why.** This is the industry-standard pattern. The tables already exist in the ER model, and it covers every acceptance criterion. It's also great learning material and code worth showing.
**Alternatives.** Firebase Auth (less to build, but less learning, and roles and tenants still live in our API); Auth.js or Clerk (third-party, and Clerk is paid at scale); server sessions in Redis (extra infrastructure).
**Consequences.** We own the security-sensitive code, so it needs good tests: login, refresh rotation, theft detection, reset and removal.

## ADR-003: Web ↔ API connection: Next.js proxies `/api/*`
**Context.** The web app (`*.web.app`) and the API (`*.run.app`) sit on different sites. Browsers block third-party cookies, so cookies set by the API wouldn't be sent back.
**Decision.**
- The browser only talks to the web origin.
- A `next.config` rewrite forwards **`/api/:path*` → the Cloud Run API URL**, so the API's `Set-Cookie` headers become first-party cookies.
- Server components call the API URL directly and pass on the user's cookies.
- The API's own URL is used only by Stripe webhooks, Cloud Scheduler and the `/docs` page.

**Why.** First-party cookies, no CORS setup and no custom domain needed.
**Alternatives.** `app.` + `api.` subdomains of our own domain (needs a paid domain); `SameSite=None` cross-site cookies (blocked by modern browsers).
**Consequences.** Every request makes one extra hop through Next.js, which is acceptable. CORS on the API stays closed except for `localhost` during development.

## ADR-004: Multi-tenancy: shared database with `agencyId`, enforced in 3 layers
**Context.** US-10 says one agency must never see another's data, and the rule must be enforced on the server.
**Decision.** One database and one schema, with an `agencyId` column on every tenant table (see the [data dictionary](../03-data-model/data-dictionary.md)). Enforcement has three layers:
1. **TenantGuard** reads the `agencyId` from the logged-in user's Membership. It's **never taken from the URL or request body**.
2. **A Prisma client extension** automatically adds `where: { agencyId }` to reads, updates and deletes on tenant models, and sets `agencyId` on create.
3. **Tests:** every endpoint has an e2e test where agency B tries agency A's IDs and must get **404**.

Asking for another tenant's data returns **404, not 403**, so the response doesn't reveal that the record exists.
**Why.** This is the simplest model, it's cheap on one free database, and it's the most common SaaS approach.
**Alternatives.** Schema per tenant or database per tenant (complex migrations, overkill); Postgres row-level security (strong, but harder with Prisma; noted as a possible later hardening step).
**Consequences.** A missed filter would leak data, which is why there are 3 layers and the cross-tenant tests are required.

## ADR-005: Authorization: role-based (Owner / Staff / Client)
**Decision.**
- A `@Roles()` decorator plus a **RolesGuard** handle route-level checks.
- **Services** handle data-level checks. A CLIENT only reaches projects whose `clientCompanyId` equals their own (otherwise 404). Only the Owner sees billing and settings, and only the Owner invites staff, changes roles or assigns staff.
- The full role-per-endpoint matrix goes in the API contract (Step 6).

**Why.** There are only three fixed roles, so simple RBAC is enough.
**Alternatives.** Permission tables or a policy library such as CASL (overkill for three roles).

## ADR-006: Database: PostgreSQL on Neon
**Decision.**
- **Neon Free plan, region AWS us-east-1.** It includes about 1 GB of storage per project, 100 compute-hours a month, and scales to zero after 5 minutes idle (sources below).
- **Prisma connection strings:** the pooled connection string for the app, and the direct connection string for migrations.
- **Prisma Migrate** owns the schema. Migrations run in CI before the API is deployed.
- **Local:** `postgres:16` in Docker Compose.

**Why.** Free, real PostgreSQL, close to Cloud Run us-east4 and S3 us-east-1.
**Alternatives.** Cloud SQL (no free tier, about $10+ a month); Supabase (pauses after a week of inactivity; extra features we don't need).
**Consequences.** Waking from idle adds about a second to the first query. Storage is capped at about 1 GB, which is plenty because files live in S3. Backups are limited to the free plan's restore window.

## ADR-007: Hosting: Firebase App Hosting + Cloud Run (US East)
**Context.** The user already has the Firebase Blaze plan and a billing account.
**Decision.**
- **Web:** Firebase App Hosting, connected to GitHub so it deploys automatically on pushes to `main`. Region us-east4 if available, otherwise us-central1.
- **API:** Cloud Run in **us-east4**. A Docker image is built and deployed by GitHub Actions.
  - **Min instances 0** (free when idle). **Max instances 2** as a cost cap.
  - The landing page sends a quiet "wake up" request so demo visitors don't feel the cold start.
- **Cost guard:** a **Google Cloud budget alert at $5/month**.
- **Free usage, checked Dec 2026:**
  - Cloud Run: about 180k vCPU-seconds, 360k GiB-seconds and 2M requests a month.
  - App Hosting: about 10 GiB of outgoing traffic a month, plus the Cloud Run and Build free tiers underneath.

**Why.** Expected cost is about $0 at showcase traffic. Both services are managed, there are no servers to look after, and everything is on one Google bill.
**Alternatives.** Vercel + Render (Render's free tier sleeps for 30–60 s); a VM (has to be maintained).
**Consequences.** Blaze has no hard spending cap, so the budget alert and max instances matter. Cold starts take a few seconds.

## ADR-008: File storage: Amazon S3 with presigned URLs
**Decision.**
- **Bucket:** private, in **us-east-1**, with **Block Public Access** on and SSE-S3 encryption on.
- **Object keys:** `agencies/{agencyId}/projects/{projectId}/{uuid}-{safeFileName}`, and logos under `agencies/{agencyId}/logo/…`.
- **Upload flow:**
  1. The browser asks the API to upload.
  2. The API checks login, tenant, role and project access, and the file type (images, PDF, ZIP, DOCX) and size.
  3. The API returns a **presigned POST** (valid 5 minutes) with a `content-length-range` up to 20 MB (2 MB for logos), enforced by S3 itself.
  4. The browser uploads directly to S3.
  5. The browser calls `confirm`. The API checks the object with `HeadObject` and creates the `File` row.
- **Download flow:** a presigned GET valid 5 minutes. Previews open inline for images and PDFs; other types download as attachments.
- **Access:**
  - An IAM user whose policy allows only `s3:PutObject`, `s3:GetObject` and `s3:DeleteObject` on this bucket.
  - Its keys are stored in Secret Manager.
  - Bucket CORS allows the web origin and `localhost:3000`.
- **Local:** RustFS in Docker Compose, using the same AWS SDK v3 code with a different endpoint. (Changed in T03: MinIO's free Docker images were withdrawn from Docker Hub and quay.io, so we use RustFS, an S3-compatible server. A test confirmed presigned POST with a size limit works: an over-size upload is rejected with `EntityTooLarge`.)
- **AWS account:** new accounts (since July 2025) get credit-based free usage, and a "Free plan" account closes after 6 months. **Pick the Paid plan at sign-up.** At showcase size S3 costs only cents, and the credits still apply. Set an **AWS budget alert of $5**.

**Why.** S3 is the most widely used storage service and a valuable skill to show. Presigned uploads keep big files away from the API, and RustFS makes offline testing easy.
**Alternatives.** Firebase Storage or Google Cloud Storage (simpler auth through Cloud Run, but a less transferable skill); Cloudflare R2.
**Consequences.** A second cloud account and one long-lived key to protect. The `StorageModule` adapter keeps the provider swappable.

## ADR-009: Email: Gmail SMTP now, Resend later
**Context.** There's no paid domain (ADR-012), and Resend only sends to your own address until a domain is verified.
**Decision.**
- **Nodemailer through Gmail SMTP** with an app password. The Google account needs 2-Step Verification. The limit is about 500 emails a day.
- **Local:** **Mailpit** catches all email.
- Emails are sent **after the database commit**. A failure is logged and doesn't break the user action; resend buttons exist for verify and invite emails.
- The **demo agency never sends email**.
- Templates are simple HTML plus a plain-text version, kept in `NotificationsModule`.

**Why.** Free, works with any recipient and needs no domain.
**Alternatives.** Resend or Postmark (need a domain); Brevo with single-sender verification (deliverability issues with a gmail.com sender).
**Consequences.** Emails come from a Gmail address and sometimes land in spam, so check spam folders when testing. **Upgrade path:** buy a domain, then switch `MailModule` to Resend. It's a config change with no feature code changes.

## ADR-010: Payments: Stripe Checkout + Customer Portal (test mode)
**Decision.**
- **Plans:** Free (2 active projects, 3 client companies, enforced on the server) and **Pro at $19/month** (unlimited). One Stripe Product "Pro" with a recurring monthly price.
- **Upgrade:** Stripe **Checkout** (subscription mode) creates or reuses the agency's `stripeCustomerId`.
- **Manage and cancel:** the Stripe **Customer Portal**. Cancelling takes effect at the end of the billing period.
- **Webhooks:**
  - The API listens for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.payment_failed`.
  - The **signature is verified against the raw request body**.
  - Each event id is stored in `StripeEvent` to ignore duplicates.
  - **Only webhooks change `Agency.plan`**; the success redirect never does.
- **Local:** the **Stripe CLI** (`stripe listen`) forwards webhooks to `localhost`.
- Test mode throughout, with test cards. The demo agency hides billing.

**Why.** Hosted pages mean no card data ever touches our app, and Stripe is the industry standard.
**Alternatives.** Paddle or Lemon Squeezy (merchant of record; overkill for a showcase); building the billing UI ourselves (PCI burden).
**Consequences.** There's a short delay between payment and the plan update while the webhook arrives, so the UI shows "your plan will update in a few seconds".

## ADR-011: Scheduled jobs: Cloud Scheduler calls an internal endpoint
**Context.** Step 4 planned an in-process cron (`@nestjs/schedule`). But Cloud Run scales to zero, so no instance may be running at night and an in-process cron wouldn't fire.
**Decision.**
- **Google Cloud Scheduler** (3 jobs free per billing account) calls `POST /internal/demo/reset` every night at 03:00 UTC.
- The call is authenticated with an OIDC token from a dedicated service account; the API checks the token's audience and service-account email.
- Locally, the reset runs with a `pnpm demo:reset` script.

**Why.** It works with scale-to-zero, it's free and it's reliable.
**Alternatives.** Keeping one instance always on (costs money); GitHub Actions cron (less reliable timing, and secrets live outside Google Cloud).
**Consequences.** This **replaces** the "@nestjs/schedule cron" decision from Step 4. Emails are still sent in-process, with no queue.

## ADR-012: Domain: free Firebase URL for now
**Decision.** Use `<app>.web.app` (on the public suffix list, so cookies are isolated from other sites) and the default `*.run.app` URL for the API.
**Why.** Free. Every feature can be built and tested without a domain.
**Consequences.** Email goes through Gmail (ADR-009). A custom domain can be added later in Firebase App Hosting along with Resend, with no code changes.

## ADR-013: Config, secrets and logging
**Decision.**
- **Config:** NestJS `ConfigModule` validates every environment variable at start-up, and the app refuses to start if one is missing.
- **Templates:** each app has a `.env.example`. Real `.env` files are never committed.
- **Production secrets** (DB URL, JWT secret, AWS keys, Gmail app password, Stripe keys and webhook secret) live in **Google Secret Manager** and are exposed to Cloud Run and App Hosting as environment variables.
- **Logging:** structured JSON logs to stdout using `nestjs-pino`, collected by Cloud Logging. Each request gets a request id. Passwords, tokens and cookies are never logged.

**Why.** Safe defaults that cost nothing, and they look professional in code review.

## ADR-014: Security baseline
**Decision.**
- **HTTP hardening:** `helmet` headers; HTTPS everywhere.
- **Cookies:** `httpOnly`, `Secure` and `SameSite=Lax`. State-changing requests must be JSON (the content-type is checked), which together with `SameSite=Lax` and the same-origin proxy blocks CSRF.
- **Input:** validated with DTOs; unknown fields are stripped (`whitelist: true`, `forbidNonWhitelisted: true`).
- **Rate limits:** the ADR-002 rate limits.
- **Errors:** one error JSON shape, and no stack traces in production.
- **Files:** type and size checked by the API and by the S3 policy. Downloads use `Content-Disposition: attachment` except for safe previews (images, PDF).
- **Dependencies:** Dependabot plus `pnpm audit` in CI.

**Why.** It covers the OWASP Top 10 basics for this kind of app, at no cost.

---

## Sources for free-tier figures (checked December 2026)
- Neon Free plan: [neon.com/docs/introduction/free-plan](https://neon.com/docs/introduction/free-plan), [neon.com/pricing](https://neon.com/pricing)
- Cloud Run pricing and free tier: [cloud.google.com/run/pricing](https://cloud.google.com/run/pricing)
- Firebase App Hosting costs: [firebase.google.com/docs/app-hosting/costs](https://firebase.google.com/docs/app-hosting/costs)
- AWS Free Tier change (July 2025): [AWS announcement](https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan), [AWS Free Tier docs](https://docs.aws.amazon.com/en_us/awsaccountbilling/latest/aboutv2/free-tier.html)
