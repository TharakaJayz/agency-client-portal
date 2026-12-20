# Data dictionary: Agency client portal

Database: **PostgreSQL**. Diagram: [er-diagram.drawio](er-diagram.drawio). This file is generated from the same definition as the diagram, so the two always match.

## Modelling rules

| Rule | Why |
| --- | --- |
| `uuid` primary keys (`gen_random_uuid()`) | IDs can't be guessed or counted in URLs; safe to create anywhere |
| `agencyId` on every tenant-owned table | Multi-tenancy: every query is filtered by the current agency, so one agency can never see another's data (US-10) |
| `User` is global; `Membership` links it to an agency | Identity is kept apart from the workspace. `UNIQUE(userId)` enforces one agency per account now and can be dropped later to allow several |
| `createdAt` / `updatedAt` on every table | Sorting, activity feeds, debugging |
| `archivedAt` instead of deleting projects | Nothing is lost; archived = read-only |
| Postgres enums for fixed lists | The database rejects invalid values |
| Tokens stored only as hashes | A leaked database can't be used to log in, reset passwords or accept invites |
| The approval decision lives on `Update` (no separate table) | The first decision is final, so one set of fields is enough |
| No activity-log table | The dashboard 'Recent activity' is built from Update and decision timestamps |
| `citext` for emails | `Sam@x.com` and `sam@x.com` are the same account (needs the `citext` extension) |

## Enums

| Enum | Values |
| --- | --- |
| `Role` | OWNER, STAFF, CLIENT |
| `Plan` | FREE, PRO |
| `ProjectStatus` | NOT_STARTED, IN_PROGRESS, IN_REVIEW, COMPLETED |
| `ApprovalStatus` | NONE, PENDING, APPROVED, CHANGES_REQUESTED |
| `AuthTokenType` | EMAIL_VERIFY, PASSWORD_RESET |
| `SubscriptionStatus` | ACTIVE, TRIALING, PAST_DUE, CANCELED, INCOMPLETE |

## Relationships

| Parent | Child | Type |
| --- | --- | --- |
| User | AuthToken | one → many |
| User | RefreshToken | one → many |
| User | Membership | one → zero or one |
| Agency | Membership | one → many (members) |
| ClientCompany | Membership | optional one → many (FK is nullable) (client users) |
| Agency | Invite | one → many |
| ClientCompany | Invite | optional one → many (FK is nullable) |
| Agency | Subscription | one → zero or one |
| Agency | ClientCompany | one → many (clients) |
| ClientCompany | Project | one → many |
| Project | ProjectAssignment | one → many |
| User | ProjectAssignment | one → many (assigned) |
| Project | Update | one → many |
| Update | Comment | one → many |
| Project | File | one → many |
| Update | File | optional one → many (FK is nullable) (attached) |
| User | Update | one → many (author) |
| User | Comment | one → many (author) |
| Agency | Project | one → many |
| Agency | Update | one → many |
| Agency | Comment | one → many |
| Agency | File | one → many |
| Agency | ProjectAssignment | one → many |
| User | Invite | one → many (invited by) |
| User | Project | one → many (created by) |
| User | File | one → many (uploaded by) |

## Accounts and sign-in

### User

A person who can log in. Global (not tenant-owned); linked to one agency through Membership.  
**Stories:** US-01, US-02, US-03, US-04, US-08

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `email` | `citext` | UQ | NOT NULL | Case-insensitive; the login name |
| `name` | `varchar(100)` |  | NOT NULL |  |
| `passwordHash` | `text` |  | NOT NULL | argon2 hash; the password itself is never stored |
| `emailVerifiedAt` | `timestamptz` |  | NULL | NULL = not verified yet (blocks the dashboard) |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |
| `updatedAt` | `timestamptz` |  | NOT NULL | Set by the ORM on every change |

**Indexes:** `UNIQUE (email)` (Log in by email)

### AuthToken

Single-use links sent by email: email verification and password reset.  
**Stories:** US-02, US-04

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `userId` | `uuid` | FK | NOT NULL → User, on delete cascade |  |
| `type` | `AuthTokenType` |  | NOT NULL | EMAIL_VERIFY or PASSWORD_RESET |
| `tokenHash` | `text` | UQ | NOT NULL | SHA-256 of the token in the link; the raw token is never stored |
| `expiresAt` | `timestamptz` |  | NOT NULL | 24 h for verify, 1 h for reset |
| `usedAt` | `timestamptz` |  | NULL | Set when used, so it works only once |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |

**Indexes:** `UNIQUE (tokenHash)` (Look up the link); `(userId, type)` (Invalidate older tokens of the same type)

### RefreshToken

Login sessions. Lets us sign a user out everywhere. Final shape confirmed in Step 5 (auth).  
**Stories:** US-03, US-04, US-09

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `userId` | `uuid` | FK | NOT NULL → User, on delete cascade |  |
| `tokenHash` | `text` | UQ | NOT NULL | Hash of the refresh token cookie |
| `expiresAt` | `timestamptz` |  | NOT NULL |  |
| `revokedAt` | `timestamptz` |  | NULL | Log out / password reset / member removed |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |

**Indexes:** `UNIQUE (tokenHash)`; `(userId)` (Revoke all sessions of a user)

## Agency workspace and team

### Agency

The tenant (customer workspace). Everything a customer owns belongs to one agency.  
**Stories:** US-01, US-05, US-23, US-24, US-25

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `name` | `varchar(100)` |  | NOT NULL |  |
| `logoKey` | `text` |  | NULL | Object-storage key of the logo |
| `plan` | `Plan` |  | NOT NULL, default FREE | FREE or PRO. Changed only by the Stripe webhook |
| `stripeCustomerId` | `text` | UQ | NULL | Created on first checkout |
| `isDemo` | `boolean` |  | NOT NULL, default false | Demo workspace: no emails, no billing, reset nightly |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |
| `updatedAt` | `timestamptz` |  | NOT NULL | Set by the ORM on every change |

**Indexes:** `UNIQUE (stripeCustomerId)` (Match webhooks to the agency)

### Membership

Links a user to an agency with a role. MVP: one membership per user.  
**Stories:** US-06, US-07, US-08, US-09, US-10

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `agencyId` | `uuid` | FK | NOT NULL → Agency, on delete cascade | Tenant key: every query filters by it |
| `userId` | `uuid` | FK UQ | NOT NULL → User, on delete cascade | UNIQUE = one agency per account (MVP decision) |
| `role` | `Role` |  | NOT NULL | OWNER, STAFF or CLIENT |
| `clientCompanyId` | `uuid` | FK | NULL → ClientCompany | Required when role = CLIENT, otherwise NULL (CHECK) |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |
| `updatedAt` | `timestamptz` |  | NOT NULL | Set by the ORM on every change |

**Indexes:** `UNIQUE (userId)` (One agency per account); `(agencyId, role)` (Team page, notify staff)

### Invite

A pending invitation to join an agency as Staff or Client.  
**Stories:** US-06, US-07, US-08, US-09

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `agencyId` | `uuid` | FK | NOT NULL → Agency, on delete cascade | Tenant key: every query filters by it |
| `email` | `citext` |  | NOT NULL |  |
| `role` | `Role` |  | NOT NULL | STAFF or CLIENT only (CHECK) |
| `clientCompanyId` | `uuid` | FK | NULL → ClientCompany | Required when role = CLIENT (CHECK) |
| `tokenHash` | `text` | UQ | NOT NULL | Resend = new token and new expiry |
| `invitedById` | `uuid` | FK | NOT NULL → User |  |
| `expiresAt` | `timestamptz` |  | NOT NULL | createdAt + 7 days |
| `acceptedAt` | `timestamptz` |  | NULL |  |
| `cancelledAt` | `timestamptz` |  | NULL |  |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |

**Indexes:** `UNIQUE (tokenHash)` (Look up the link); `UNIQUE (agencyId, email) WHERE acceptedAt IS NULL AND cancelledAt IS NULL` (Only one pending invite per email)

## Billing

### Subscription

Copy of the agency's Stripe subscription. Written only by Stripe webhooks.  
**Stories:** US-23, US-24

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `agencyId` | `uuid` | FK UQ | NOT NULL → Agency, on delete cascade | One subscription per agency |
| `stripeSubscriptionId` | `text` | UQ | NOT NULL |  |
| `stripePriceId` | `text` |  | NOT NULL | Which Pro price |
| `status` | `SubscriptionStatus` |  | NOT NULL | Mirrors Stripe |
| `currentPeriodEnd` | `timestamptz` |  | NOT NULL | Downgrade to Free after this if cancelled |
| `cancelAtPeriodEnd` | `boolean` |  | NOT NULL, default false |  |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |
| `updatedAt` | `timestamptz` |  | NOT NULL | Set by the ORM on every change |

**Indexes:** `UNIQUE (agencyId)`; `UNIQUE (stripeSubscriptionId)` (Match webhooks)

### StripeEvent

Stripe webhook events already handled, so a repeated event is ignored (idempotency).  
**Stories:** US-23

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `text` | PK |  | Stripe event id (evt_…) |
| `type` | `text` |  | NOT NULL |  |
| `processedAt` | `timestamptz` |  | NOT NULL, default now() |  |

## Clients and projects

### ClientCompany

A customer of the agency. Groups client users and projects.  
**Stories:** US-07, US-11, US-24

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `agencyId` | `uuid` | FK | NOT NULL → Agency, on delete cascade | Tenant key: every query filters by it |
| `name` | `varchar(120)` |  | NOT NULL |  |
| `website` | `text` |  | NULL |  |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |
| `updatedAt` | `timestamptz` |  | NOT NULL | Set by the ORM on every change |

**Indexes:** `UNIQUE (agencyId, name)` (No duplicate client names in one agency)

### Project

A piece of work for one client company.  
**Stories:** US-12, US-13, US-14, US-24

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `agencyId` | `uuid` | FK | NOT NULL → Agency, on delete cascade | Tenant key: every query filters by it |
| `clientCompanyId` | `uuid` | FK | NOT NULL → ClientCompany, on delete restrict | Same agency as the project |
| `name` | `varchar(150)` |  | NOT NULL |  |
| `description` | `text` |  | NULL |  |
| `status` | `ProjectStatus` |  | NOT NULL, default NOT_STARTED |  |
| `dueDate` | `date` |  | NULL |  |
| `archivedAt` | `timestamptz` |  | NULL | Archived = read-only, hidden by default |
| `createdById` | `uuid` | FK | NOT NULL → User |  |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |
| `updatedAt` | `timestamptz` |  | NOT NULL | Set by the ORM on every change |

**Indexes:** `(agencyId, archivedAt, status)` (Project list and filters; plan-limit count); `(clientCompanyId)` (Client's projects)

### ProjectAssignment

Which staff are assigned to which project (many-to-many).  
**Stories:** US-14

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `projectId` | `uuid` | PK FK | → Project, on delete cascade |  |
| `userId` | `uuid` | PK FK | → User, on delete cascade | Must be Owner or Staff of the same agency |
| `agencyId` | `uuid` | FK | NOT NULL → Agency, on delete cascade | Tenant key: every query filters by it |
| `assignedAt` | `timestamptz` |  | NOT NULL, default now() |  |

**Indexes:** `PRIMARY KEY (projectId, userId)` (No double assignment); `(userId)` ('My projects first')

## Updates, comments and files

### Update

A progress post on a project. Holds the approval request and the client's decision.  
**Stories:** US-15, US-17, US-18, US-20, US-21

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `agencyId` | `uuid` | FK | NOT NULL → Agency, on delete cascade | Tenant key: every query filters by it |
| `projectId` | `uuid` | FK | NOT NULL → Project, on delete cascade |  |
| `authorId` | `uuid` | FK | NOT NULL → User | Owner or Staff |
| `title` | `varchar(150)` |  | NOT NULL |  |
| `body` | `text` |  | NOT NULL |  |
| `approvalStatus` | `ApprovalStatus` |  | NOT NULL, default NONE |  |
| `approvalRequestedAt` | `timestamptz` |  | NULL | Set when 'needs approval' is ticked |
| `decidedById` | `uuid` | FK | NULL → User | The client user who decided |
| `decidedAt` | `timestamptz` |  | NULL | Set together with decidedById |
| `decisionNote` | `text` |  | NULL | Required when CHANGES_REQUESTED (CHECK) |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |
| `updatedAt` | `timestamptz` |  | NOT NULL | Set by the ORM on every change |

**Indexes:** `(projectId, createdAt DESC)` (Feed, newest first); `(agencyId, approvalStatus)` (Dashboards: waiting / changes requested)

### Comment

A comment on an update, by staff or a client.  
**Stories:** US-16

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `agencyId` | `uuid` | FK | NOT NULL → Agency, on delete cascade | Tenant key: every query filters by it |
| `updateId` | `uuid` | FK | NOT NULL → Update, on delete cascade |  |
| `authorId` | `uuid` | FK | NOT NULL → User |  |
| `body` | `text` |  | NOT NULL |  |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |
| `updatedAt` | `timestamptz` |  | NOT NULL | Set by the ORM on every change |

**Indexes:** `(updateId, createdAt)` (Comments in order)

### File

A file stored in object storage, attached to an update (and so to a project).  
**Stories:** US-19

| Field | Type | Key | Constraints | Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | PK | default gen_random_uuid() |  |
| `agencyId` | `uuid` | FK | NOT NULL → Agency, on delete cascade | Tenant key: every query filters by it |
| `projectId` | `uuid` | FK | NOT NULL → Project, on delete cascade | Files tab lists by project |
| `updateId` | `uuid` | FK | NULL → Update, on delete set null | The update it was posted with |
| `uploadedById` | `uuid` | FK | NOT NULL → User |  |
| `fileName` | `varchar(255)` |  | NOT NULL | Original name, shown to users |
| `mimeType` | `varchar(100)` |  | NOT NULL | Allowed: images, PDF, ZIP, DOCX |
| `sizeBytes` | `integer` |  | NOT NULL, CHECK ≤ 20 MB |  |
| `storageKey` | `text` | UQ | NOT NULL | Private path in storage; downloads use short-lived signed URLs |
| `createdAt` | `timestamptz` |  | NOT NULL, default now() |  |

**Indexes:** `(projectId, createdAt DESC)` (Files tab); `(updateId)` (Files of an update)

## Rules enforced in code (not by the database)

- A Project's `clientCompanyId`, and every FK between tenant tables, must point to a row of the **same agency**. Optional hardening: composite FKs on `(agencyId, id)`.
- `ProjectAssignment.userId` must be an Owner or Staff member of the agency.
- Only a CLIENT of the project's company can decide on an update, and only while `approvalStatus = PENDING`.
- **Plan limits (Free):** count non-archived Projects (max 2) and ClientCompanies (max 3) before creating new ones.
- When a member is removed, delete the Membership and revoke all of their RefreshTokens (access ends immediately).
- Demo agency (`isDemo = true`): emails and billing are skipped; a nightly job reseeds its data.
