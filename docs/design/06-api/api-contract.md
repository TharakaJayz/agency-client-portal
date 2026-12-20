# API contract: Agency client portal

The REST API that the Next.js app calls. It's served by NestJS and documented automatically by Swagger at `/api/docs`.
Built from: the [user stories](../../planning/Phase-2-MVP-Scope.md), the [wireframes](../02-wireframes/index.html), the [data model](../03-data-model/data-dictionary.md) and the [decision log](../05-decisions/decision-log.md).

**Who can call an endpoint:** **O** Owner · **S** Staff · **C** Client · **Public** (no login) · **Internal** (Cloud Scheduler only).
Shapes are written as TypeScript types. They become NestJS DTO classes and the generated frontend client.

---

## 1. Conventions

| Topic | Rule |
| --- | --- |
| Base path | All routes start with **`/api`**. The browser calls `<web>/api/...` and Next.js forwards it to Cloud Run (ADR-003). No `/v1` in the URL for the MVP |
| Format | JSON in and out, `camelCase` fields, IDs are UUID strings, dates are ISO-8601 UTC strings (`"2027-01-20T10:30:00Z"`). Due dates are `"YYYY-MM-DD"` |
| Auth | `access_token` and `refresh_token` httpOnly cookies (ADR-002). No `Authorization` header |
| Session expiry | Any call can return `401`. The frontend then calls `POST /auth/refresh` once and retries; if the refresh also fails, it sends the user to `/login` |
| Tenant | The agency always comes from the logged-in user, never from the URL or body. Another agency's IDs return **`404`** (ADR-004) |
| Clients | A Client only sees projects of **their** client company. Anything else returns `404` |
| Validation | Unknown fields are rejected. Strings are trimmed. Invalid input returns `422` with per-field details |
| Lists | `?page=1&pageSize=20` (max 100). The response is `Page<T>` (below). Default order is newest first unless noted |
| Success codes | `200` OK with body · `201` created · `202` accepted (an email may have been sent) · `204` no body |
| Demo agency | Billing endpoints return `403 DEMO_MODE`. Emails are skipped silently |

### Error format (every error)

```ts
type ApiError = {
  statusCode: number;     // 401
  code: string;           // machine-readable, e.g. "INVALID_CREDENTIALS"
  message: string;        // human-readable, safe to show
  details?: Record<string, string[]> | Record<string, unknown>; // e.g. field errors or limit info
};
```

| Status | Common `code` values |
| --- | --- |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `SESSION_EXPIRED` |
| 403 | `FORBIDDEN` (wrong role), `EMAIL_NOT_VERIFIED`, `NO_WORKSPACE`, `PLAN_LIMIT_REACHED`, `DEMO_MODE` |
| 404 | `NOT_FOUND` (including other tenants' data) |
| 409 | `EMAIL_TAKEN`, `ALREADY_MEMBER`, `ALREADY_INVITED`, `NAME_TAKEN`, `HAS_PROJECTS`, `PROJECT_ARCHIVED`, `NOT_PENDING`, `ALREADY_PRO` |
| 410 | `TOKEN_INVALID` (expired, used or unknown link: verify, reset or invite) |
| 422 | `VALIDATION_FAILED` (`details` = field → messages), `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `UPLOAD_NOT_FOUND` |
| 429 | `RATE_LIMITED` |

Plan limit example (US-24). The frontend shows the upgrade dialog, or "ask your owner" for Staff:
```json
{ "statusCode": 403, "code": "PLAN_LIMIT_REACHED", "message": "The Free plan allows 2 active projects.",
  "details": { "resource": "projects", "limit": 2, "used": 2 } }
```

### Shared types

```ts
type Role = "OWNER" | "STAFF" | "CLIENT";
type Plan = "FREE" | "PRO";
type ProjectStatus = "NOT_STARTED" | "IN_PROGRESS" | "IN_REVIEW" | "COMPLETED";
type ApprovalStatus = "NONE" | "PENDING" | "APPROVED" | "CHANGES_REQUESTED";

type Page<T> = { items: T[]; page: number; pageSize: number; total: number };

type UserRef = { id: string; name: string };                       // author, assignee, etc.
type CompanyRef = { id: string; name: string };

type Session = {                                                   // returned by login, verify, accept invite, demo login, GET /auth/me
  user: { id: string; name: string; email: string };
  role: Role;
  agency: { id: string; name: string; logoUrl: string | null; plan: Plan; isDemo: boolean };
  clientCompany: CompanyRef | null;                                // set when role = CLIENT
};

type Member = { id: string /* membershipId */; user: { id: string; name: string; email: string };
                role: Role; clientCompany: CompanyRef | null; joinedAt: string };

type Invite = { id: string; email: string; role: "STAFF" | "CLIENT"; clientCompany: CompanyRef | null;
                invitedBy: UserRef; expiresAt: string; createdAt: string };

type ClientCompany = { id: string; name: string; website: string | null;
                       clientUserCount: number; projectCount: number; createdAt: string };

type ProjectSummary = { id: string; name: string; status: ProjectStatus; dueDate: string | null;
                        clientCompany: CompanyRef; assignees: UserRef[]; archived: boolean;
                        lastUpdateAt: string | null; pendingApprovalCount: number };
type Project = ProjectSummary & { description: string | null; createdBy: UserRef; createdAt: string; updatedAt: string };

type FileItem = { id: string; fileName: string; mimeType: string; sizeBytes: number;
                  updateId: string | null; uploadedBy: UserRef; createdAt: string; previewable: boolean };

type Approval = { status: ApprovalStatus; requestedAt: string | null;
                  decidedBy: UserRef | null; decidedAt: string | null; note: string | null };

type UpdateItem = { id: string; projectId: string; title: string; body: string; author: UserRef;
                    approval: Approval; files: FileItem[]; commentCount: number; createdAt: string; updatedAt: string };

type Comment = { id: string; updateId: string; author: UserRef & { role: Role }; body: string; createdAt: string };

type PresignedUpload = { url: string; fields: Record<string, string>; key: string; expiresAt: string }; // S3 presigned POST
```

### File upload flow (used by project files and the logo)
1. `POST …/upload-url` with `{ fileName, contentType, sizeBytes }`. The API checks access, type and size, then returns a `PresignedUpload`, valid 5 minutes.
2. The browser sends a `multipart/form-data` POST to `url` with every entry of `fields`, plus `file` last. S3 enforces the size limit itself.
3. `POST …` (confirm) with `{ key, fileName }`. The API checks the object exists with `HeadObject` and saves the `File` row.

**Allowed types:**
- Project files: `image/png`, `image/jpeg`, `image/gif`, `image/webp`, `application/pdf`, `application/zip`, `.docx`, max **20 MB**.
- Logo: PNG, JPEG, SVG or WebP, max **2 MB**.

---

## 2. Endpoints

### 2.1 Auth (`AuthModule`), US-01 to US-04

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `POST /auth/signup` | Public | `{ name, email, password, agencyName }` | `201 { email }`. Creates the user, agency (FREE) and OWNER membership, then sends the verify email. **No login yet** | 409 `EMAIL_TAKEN`, 422, 429 |
| `POST /auth/verify-email` | Public | `{ token }` | `200 Session` + sets cookies (signs the user in) | 410 `TOKEN_INVALID` |
| `POST /auth/resend-verification` | Public | `{ email }` | `202` (always the same response) | 429 |
| `POST /auth/login` | Public | `{ email, password }` | `200 Session` + sets cookies | 401 `INVALID_CREDENTIALS`, 403 `EMAIL_NOT_VERIFIED`, 403 `NO_WORKSPACE`, 429 |
| `POST /auth/refresh` | Public (refresh cookie) | none | `204` + new cookies (rotation) | 401 `SESSION_EXPIRED` (reuse detected → all sessions revoked) |
| `POST /auth/logout` | O S C | none | `204` + clears cookies, revokes this session | none |
| `POST /auth/forgot-password` | Public | `{ email }` | `202` (always the same response) | 429 |
| `POST /auth/reset-password` | Public | `{ token, password }` | `204`. Revokes all sessions | 410 `TOKEN_INVALID`, 422 |
| `GET /auth/me` | O S C | none | `200 Session` | 401, 403 `NO_WORKSPACE` |

Password rules: 8–128 characters. `NO_WORKSPACE` is the case where a removed member logs in.

### 2.2 Workspace and members (`WorkspaceModule`), US-05, US-09, US-10, US-24

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `GET /workspace` | O S | none | `200 { id, name, logoUrl, plan, isDemo, usage: { projects: { used, limit }, clientCompanies: { used, limit } } }` (`limit` is `null` on Pro) | none |
| `PATCH /workspace` | O | `{ name }` | `200` same as GET | 422 |
| `POST /workspace/logo/upload-url` | O | `{ fileName, contentType, sizeBytes }` | `200 PresignedUpload` | 422 `FILE_TYPE_NOT_ALLOWED` / `FILE_TOO_LARGE` |
| `PUT /workspace/logo` | O | `{ key }` (confirm) | `200 { logoUrl }`. Replaces the old logo | 422 `UPLOAD_NOT_FOUND` |
| `DELETE /workspace/logo` | O | none | `204` | none |
| `GET /members?role=OWNER,STAFF` | O S | query: `role` (optional, comma-separated) | `200 Member[]` (the team page uses OWNER,STAFF; Staff get it read-only) | none |
| `PATCH /members/:id` | O | `{ role: "OWNER" \| "STAFF" }` | `200 Member` | 403 (target is a client), 409 (can't change own role) |
| `DELETE /members/:id` | O; **S only for CLIENT members** | none | `204`. Deletes the membership and revokes the person's sessions (access ends immediately) | 403, 409 (can't remove yourself) |

### 2.3 Invites (`InvitesModule`), US-06 to US-08

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `GET /invites?role=&clientCompanyId=` | O S | query filters | `200 Invite[]` (pending only) | none |
| `POST /invites` | O for `STAFF`; O S for `CLIENT` | `{ email, role, clientCompanyId? }` (`clientCompanyId` required when role = CLIENT) | `201 Invite` + sends the invite email (expires in 7 days) | 409 `ALREADY_MEMBER` (email belongs to any account, under the one-agency rule), 409 `ALREADY_INVITED`, 404 company, 422 |
| `POST /invites/:id/resend` | O S (S: client invites only) | none | `200 Invite` (new token and expiry) | 404 |
| `DELETE /invites/:id` | O S (S: client invites only) | none | `204` (cancelled) | 404 |
| `GET /invites/by-token/:token` | Public | none | `200 { email, role, agencyName, inviterName, clientCompanyName }` (for the accept page) | 410 `TOKEN_INVALID` |
| `POST /invites/accept` | Public | `{ token, name, password }` | `200 Session` + sets cookies. Creates a verified user and membership | 410 `TOKEN_INVALID`, 409 `EMAIL_TAKEN`, 422 |

### 2.4 Client companies (`ClientsModule`), US-07, US-11, US-24

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `GET /client-companies?search=` | O S | none | `200 ClientCompany[]` (sorted by name) | none |
| `POST /client-companies` | O S | `{ name, website? }` | `201 ClientCompany` | 403 `PLAN_LIMIT_REACHED`, 409 `NAME_TAKEN`, 422 |
| `GET /client-companies/:id` | O S | none | `200 ClientCompany & { users: Member[]; pendingInvites: Invite[]; projects: ProjectSummary[] }` | 404 |
| `PATCH /client-companies/:id` | O S | `{ name?, website? }` | `200 ClientCompany` | 404, 409 `NAME_TAKEN` |
| `DELETE /client-companies/:id` | O | none | `204` | 409 `HAS_PROJECTS` (archive the projects instead) |

### 2.5 Projects (`ProjectsModule`), US-12 to US-14, US-24

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `GET /projects` | O S C | query: `status`, `clientCompanyId`, `search`, `archived=false` (default), `page`, `pageSize` | `200 Page<ProjectSummary>`. Staff: assigned projects first. Client: only their company's | none |
| `POST /projects` | O S | `{ name, clientCompanyId, description?, status?, dueDate?, assigneeIds? }` (`assigneeIds` only from O) | `201 Project` | 403 `PLAN_LIMIT_REACHED`, 404 company, 422 |
| `GET /projects/:id` | O S C | none | `200 Project` | 404 |
| `PATCH /projects/:id` | O S | `{ name?, description?, status?, dueDate?, clientCompanyId? }` | `200 Project` | 404, 409 `PROJECT_ARCHIVED`, 422 |
| `PUT /projects/:id/assignees` | O | `{ userIds: string[] }` (Owner or Staff members only) | `200 Project` | 404, 422 (user isn't Owner or Staff) |
| `POST /projects/:id/archive` | O S | none | `200 Project` (read-only from now on) | 404 |
| `POST /projects/:id/unarchive` | O S | none | `200 Project` | 403 `PLAN_LIMIT_REACHED`, 404 |

Archived projects reject every write to the project, its updates, comments and files with `409 PROJECT_ARCHIVED`.

### 2.6 Updates, comments and approvals (`UpdatesModule`), US-15 to US-18

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `GET /projects/:id/updates` | O S C | `page`, `pageSize` | `200 Page<UpdateItem>`, newest first | 404 |
| `POST /projects/:id/updates` | O S | `{ title, body, requestApproval: boolean, fileIds?: string[] }` (`fileIds` = files already confirmed on this project and not yet attached) | `201 UpdateItem`. If `requestApproval`, status becomes `PENDING` and every client user of the company gets an email | 404, 409 `PROJECT_ARCHIVED`, 422 |
| `GET /updates/:id` | O S C | none | `200 UpdateItem` | 404 |
| `PATCH /updates/:id` | O, or S if the author | `{ title?, body? }` | `200 UpdateItem` | 404, 409 `NOT_PENDING` (can't edit after a decision) |
| `POST /updates/:id/decision` | C | `{ decision: "APPROVE" \| "REQUEST_CHANGES", note? }` (`note` is required for REQUEST_CHANGES, max 1000 characters) | `200 UpdateItem`. Emails the assigned staff and the author | 404, 409 `NOT_PENDING` (already decided, or no approval requested), 422 |
| `GET /updates/:id/comments` | O S C | `page`, `pageSize` (oldest first) | `200 Page<Comment>` | 404 |
| `POST /updates/:id/comments` | O S C | `{ body }` (1–2000 characters) | `201 Comment` (no email) | 404, 409 `PROJECT_ARCHIVED`, 422 |

### 2.7 Files (`FilesModule`), US-19

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `POST /projects/:id/files/upload-url` | O S | `{ fileName, contentType, sizeBytes }` | `200 PresignedUpload` | 404, 409 `PROJECT_ARCHIVED`, 422 `FILE_TYPE_NOT_ALLOWED` / `FILE_TOO_LARGE` |
| `POST /projects/:id/files` | O S | `{ key, fileName }` (confirm upload) | `201 FileItem` (`updateId: null` until attached to an update) | 422 `UPLOAD_NOT_FOUND` |
| `GET /projects/:id/files` | O S C | `page`, `pageSize` | `200 Page<FileItem>` (files tab; clients see only files attached to updates) | 404 |
| `GET /files/:id/download-url?disposition=inline` | O S C | `disposition`: `inline` (preview, images and PDF only) or `attachment` (default) | `200 { url, expiresAt }` (5 minutes) | 404 |
| `DELETE /files/:id` | O, or S if the uploader | none | `204`. Only while not attached to an update | 404, 409 (already attached) |

Files that were uploaded but never attached are deleted after 24 hours by the nightly job.

### 2.8 Dashboards (`DashboardModule`), US-20, US-21

| Method and path | Who | Response |
| --- | --- | --- |
| `GET /dashboard/agency` | O S | `200 { stats: { activeProjects, waitingForApproval, changesRequested }, needsAttention: UpdateItem[] /* PENDING + CHANGES_REQUESTED, max 10 */, myProjects: ProjectSummary[] /* assigned first, max 10 */, recentActivity: Activity[] /* max 15 */, setup: { hasLogo, hasStaff, hasClient, hasProject } }` |
| `GET /dashboard/client` | C | `200 { waitingForMe: UpdateItem[], projects: ProjectSummary[], latestUpdates: UpdateItem[] /* max 10 */ }` |

```ts
type Activity = { type: "UPDATE_POSTED" | "APPROVED" | "CHANGES_REQUESTED"; at: string;
                  actor: UserRef; project: { id: string; name: string }; update: { id: string; title: string } };
// Built from Update.createdAt and Update.decidedAt (no activity-log table)
```

### 2.9 Billing (`BillingModule`), US-23, US-24

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `GET /billing` | O | none | `200 { plan, usage /* same as /workspace */, subscription: { status, currentPeriodEnd, cancelAtPeriodEnd } \| null, pro: { amount: 1900, currency: "usd", interval: "month" } }` | 403 `DEMO_MODE` |
| `POST /billing/checkout-session` | O | none | `200 { url }` (Stripe Checkout; the browser redirects there) | 409 `ALREADY_PRO`, 403 `DEMO_MODE` |
| `POST /billing/portal-session` | O | none | `200 { url }` (Stripe Customer Portal) | 404 (no Stripe customer yet), 403 `DEMO_MODE` |
| `POST /billing/webhook` | Public (Stripe signature) | raw Stripe event | `200 { received: true }`. Handles `checkout.session.completed`, `customer.subscription.updated` / `.deleted`, `invoice.payment_failed`; ignores duplicates | 400 bad signature |

Checkout `success_url` = `/billing?checkout=success` and `cancel_url` = `/billing?checkout=cancelled`. The page only shows a message; the plan changes only through the webhook.

### 2.10 Demo and system (`DemoModule`, health), US-25

| Method and path | Who | Request | Response | Errors |
| --- | --- | --- | --- | --- |
| `POST /demo/login` | Public | `{ view: "AGENCY" \| "CLIENT" }` | `200 Session` + sets cookies (demo Owner or demo Client). Rate limited | 429 |
| `POST /internal/demo/reset` | Internal (Cloud Scheduler OIDC token) | none | `204`. Re-seeds the demo agency and deletes unattached files older than 24 hours | 401 / 403 |
| `GET /health` | Public | none | `200 { status: "ok" }`. Used by Cloud Run and the landing-page warm-up ping (no database call) | none |

---

## 3. Story → endpoint coverage

| Story | Endpoints |
| --- | --- |
| US-01 Sign up | `POST /auth/signup` |
| US-02 Verify email | `POST /auth/verify-email`, `POST /auth/resend-verification` |
| US-03 Log in / out | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` |
| US-04 Reset password | `POST /auth/forgot-password`, `/auth/reset-password` |
| US-05 Name and logo | `PATCH /workspace`, `/workspace/logo*` |
| US-06 Invite staff | `POST /invites`, `/invites/:id/resend`, `DELETE /invites/:id` |
| US-07 Invite client | `POST /invites` (role CLIENT), `GET /client-companies/:id` |
| US-08 Accept invite | `GET /invites/by-token/:token`, `POST /invites/accept` |
| US-09 Manage members | `GET /members`, `PATCH /members/:id`, `DELETE /members/:id` |
| US-10 Data isolation | All endpoints (tenant guard, 404 rule, client company check) |
| US-11 Client companies | `/client-companies` CRUD |
| US-12 Projects | `GET/POST /projects`, `GET/PATCH /projects/:id`, `archive`/`unarchive` |
| US-13 Project status | `PATCH /projects/:id` (`status`) |
| US-14 Assign staff | `PUT /projects/:id/assignees`, `GET /projects` (assigned first) |
| US-15 Post update | `POST /projects/:id/updates`, `GET /projects/:id/updates` |
| US-16 Comments | `GET/POST /updates/:id/comments` |
| US-17 Request approval | `POST /projects/:id/updates` (`requestApproval: true`) |
| US-18 Approve / request changes | `POST /updates/:id/decision` |
| US-19 Files | `/projects/:id/files*`, `/files/:id/download-url`, `DELETE /files/:id` |
| US-20 Agency dashboard | `GET /dashboard/agency` |
| US-21 Client dashboard | `GET /dashboard/client` |
| US-22 Emails | Sent by signup, resend, forgot-password, invites, updates (approval requested) and decision |
| US-23 Plans and payment | `GET /billing`, `/billing/checkout-session`, `/billing/portal-session`, `/billing/webhook` |
| US-24 Plan limits | `PLAN_LIMIT_REACHED` on `POST /projects`, `/projects/:id/unarchive`, `POST /client-companies`; `usage` in `GET /workspace` |
| US-25 Demo | `POST /demo/login`, `POST /internal/demo/reset` |
| US-26 Responsive | Frontend only |

**Total:** 56 endpoints across 10 modules. All 26 stories are covered.
