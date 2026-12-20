# Phase 2: Define the MVP scope

**Project:** Agency client portal (personal showcase project)
**Goal of this phase:** turn the idea into a fixed list of what will and won't be built, before any design or code.
**Time box:** about 1 week (weeknights + one weekend)

---

## 1. The idea in one paragraph

A web app where a small agency (web, design or marketing) keeps all its clients updated in one place. Agency staff post progress updates and files; each client logs in to see only their own projects, comment, and approve work or ask for changes. It replaces scattered emails, WhatsApp messages and Drive links.

## 2. Users (roles)

| Role | Who they are | Main goal |
| --- | --- | --- |
| Agency owner | Runs the agency, sets up the account | Keep clients happy and organised, manage team and billing |
| Agency staff | Designers, developers, marketers | Share progress and get approvals quickly |
| Client | The agency's customer | See progress, give feedback, approve work |

---

## 3. Work to do in this phase

- [ ] **Task 1: Brainstorm every feature** (section 4). Add any you think of.
- [ ] **Task 2: Sort features** into Must-have / Nice-to-have / Later (section 4).
- [ ] **Task 3: Group must-haves into 5–7 core features** (section 5).
- [ ] **Task 4: Write user stories** for every must-have (section 6).
- [ ] **Task 5: Add acceptance criteria** to each story (section 6).
- [ ] **Task 6: Write the "Not building" list** (section 7).
- [ ] **Task 7: Review the scope** against your time budget (section 8).
- [ ] **Task 8: Freeze the scope** and sign it off (section 9).

---

## 4. Feature brainstorm and sorting

Mark each with **M** (must-have), **N** (nice-to-have) or **L** (later). Suggested values are filled in; change them if you disagree.

| # | Feature | Suggested |
| --- | --- | --- |
| 1 | Sign up as agency owner (creates the agency workspace) | M |
| 2 | Log in / log out | M |
| 3 | Email verification | M |
| 4 | Forgot / reset password | M |
| 5 | Agency workspace settings (name, logo) | M |
| 6 | Invite staff by email | M |
| 7 | Invite clients by email | M |
| 8 | Accept invite and set password | M |
| 9 | Manage members (change role, remove) | M |
| 10 | Role-based access (Owner, Staff, Client) | M |
| 11 | Client companies (group client users under a company) | M |
| 12 | Create / edit / archive projects | M |
| 13 | Project status (Not started, In progress, In review, Completed) | M |
| 14 | Assign staff to projects | M |
| 15 | Post progress updates on a project | M |
| 16 | Comments on updates | M |
| 17 | Request client approval on an update | M |
| 18 | Client approves or requests changes | M |
| 19 | Upload / download / preview files | M |
| 20 | Agency dashboard (overview, waiting approvals, activity) | M |
| 21 | Client dashboard (their projects, items needing approval) | M |
| 22 | Subscription plans (Free / Pro) with payment | M |
| 23 | Plan limits (e.g. Free = 2 projects) | M |
| 24 | Email notifications (invites, approvals needed/given) | M |
| 25 | One-click demo account with sample data | M |
| 26 | Responsive / mobile-friendly UI | M |
| 27 | AI weekly progress summary for clients | N |
| 28 | Activity log per project | N |
| 29 | In-app notifications (bell icon) | N |
| 30 | Search across projects and files | N |
| 31 | Invoices with payment links | L |
| 32 | Custom branding per agency (colours, custom domain) | L |
| 33 | Task checklists inside projects | L |
| 34 | Google sign-in | L |
| 35 | Real-time chat | L |
| 36 | Time tracking | L |
| 37 | Mobile app | L |
| 38 | Multiple languages | L |

---

## 5. Core features (MVP)

The 26 must-haves group into **7 core features**:

1. **Accounts and access**: sign up, login, verification, password reset (1–4)
2. **Agency workspace and team**: workspace settings, invites, members, roles (5–10)
3. **Clients and projects**: client companies, projects, status, staff assignment (11–14)
4. **Updates, comments and approvals**: the core workflow (15–18)
5. **File sharing**: upload, download, preview (19)
6. **Dashboards and notifications**: agency + client dashboards, emails (20, 21, 24)
7. **Billing and showcase polish**: plans, limits, demo account, responsive UI (22, 23, 25, 26)

---

## 6. User stories with acceptance criteria

Format: *As a [user], I want to [action] so that [benefit].*

### Feature 1: Accounts and access

**US-01** As an agency owner, I want to sign up with my name, email, password and agency name so that I get my own agency workspace.
- [ ] Sign-up creates the user, the workspace and makes me the Owner
- [ ] Email must be unique; password has minimum rules
- [ ] Clear error messages for invalid input

**US-02** As any user, I want to verify my email so that the account is trusted.
- [ ] A verification email is sent after sign-up
- [ ] Clicking the link marks the email as verified
- [ ] Link expires after a set time and can be re-sent

**US-03** As any user, I want to log in and log out so that my data stays private.
- [ ] Correct email and password logs me in to my workspace
- [ ] Wrong details show a generic error
- [ ] Logging out ends the session

**US-04** As any user, I want to reset a forgotten password so that I can get back in.
- [ ] "Forgot password" sends a reset link
- [ ] Link works once and expires
- [ ] Old password stops working after reset

### Feature 2: Agency workspace and team

**US-05** As an owner, I want to set my agency name and logo so that clients see my brand.
- [ ] Owner can edit name and upload a logo
- [ ] Logo shows in the app header for staff and clients

**US-06** As an owner, I want to invite staff by email so that my team can work in the portal.
- [ ] Invite email contains a link to join
- [ ] Invite expires after 7 days; owner can re-send or cancel

**US-07** As an owner or staff member, I want to invite a client user and link them to a client company so that they can see their projects.
- [ ] Invite sets the role to Client and the company
- [ ] Client sees only that company's projects after joining

**US-08** As an invited person, I want to accept the invite and set my password so that I can start using the portal.
- [ ] Invite link opens a set-password page
- [ ] After setting a password I land on the right dashboard for my role

**US-09** As an owner, I want to change roles and remove members so that access stays correct.
- [ ] Owner can change Staff ↔ Owner and remove anyone except themselves
- [ ] Removed users lose access immediately

**US-10** As an owner, I want each role to see only what it should so that client data stays safe.
- [ ] Clients never see other clients' projects, files or comments
- [ ] One agency can never see another agency's data
- [ ] Rules are enforced on the server, not just hidden in the UI

### Feature 3: Clients and projects

**US-11** As an owner or staff, I want to create client companies so that I can organise work by customer.
- [ ] Create, edit and list client companies

**US-12** As an owner or staff, I want to create a project for a client so that work has a home.
- [ ] Project has name, description, client, status and due date
- [ ] Projects can be edited and archived

**US-13** As an owner or staff, I want to set the project status so that everyone knows where it stands.
- [ ] Status options: Not started, In progress, In review, Completed
- [ ] Status is visible on lists and the project page

**US-14** As an owner, I want to assign staff to projects so that responsibility is clear.
- [ ] One or more staff can be assigned
- [ ] Staff see their assigned projects first

### Feature 4: Updates, comments and approvals

**US-15** As staff, I want to post a progress update on a project so that the client knows what's happening.
- [ ] Update has text and optional attached files
- [ ] Updates show newest first on the project page

**US-16** As staff or a client, I want to comment on an update so that we can discuss it in one place.
- [ ] Comments show author, time and text
- [ ] Clients can only comment on their own projects

**US-17** As staff, I want to mark an update as "needs approval" so that the client knows a decision is needed.
- [ ] The update is clearly labelled as waiting for approval
- [ ] The client receives an email

**US-18** As a client, I want to approve or request changes on an update so that the agency knows what to do next.
- [ ] Client can Approve, or Request changes with a short note
- [ ] Status is shown on the update; staff get an email

### Feature 5: File sharing

**US-19** As staff, I want to upload files to a project so that clients can review them.
- [ ] Allowed types and a maximum size are enforced
- [ ] Images and PDFs can be previewed; all files can be downloaded
- [ ] Only people with access to the project can open its files

### Feature 6: Dashboards and notifications

**US-20** As an owner or staff, I want a dashboard so that I can see what needs attention.
- [ ] Shows active projects, items waiting for client approval and recent activity

**US-21** As a client, I want a dashboard so that I can quickly see my projects and what needs my input.
- [ ] Shows my projects, latest updates and items waiting for my approval

**US-22** As any user, I want email notifications for important events so that I don't miss anything.
- [ ] Emails for: invite, verification, password reset, approval needed, approval given / changes requested

### Feature 7: Billing and showcase polish

**US-23** As an owner, I want to choose a Free or Pro plan and pay by card so that I can unlock more usage.
- [ ] Free and Pro plans are shown clearly
- [ ] Owner can upgrade, manage and cancel the subscription
- [ ] Plan changes update the workspace automatically (test mode is fine)

**US-24** As an owner on the Free plan, I want to see clear limits so that I know when to upgrade.
- [ ] Free plan limits (e.g. 2 projects, 3 clients) are enforced on the server
- [ ] A friendly message with an upgrade button appears at the limit

**US-25** As a visitor (potential client of mine), I want to try a demo in one click so that I can judge the app without signing up.
- [ ] "Try the demo" logs in to a workspace with realistic sample data
- [ ] Demo data can be reset

**US-26** As any user, I want the app to work well on my phone so that I can check updates anywhere.
- [ ] All main pages are usable on a phone screen

---

## 7. Not building (until after launch)

To avoid scope creep, these are **out** of the MVP:

- AI weekly summary (nice-to-have, only if time is left after MVP)
- Activity log, in-app notifications, search
- Invoices and payment links for clients
- Custom branding / custom domains per agency
- Task checklists, time tracking, real-time chat
- Google or social sign-in
- Mobile app, multiple languages
- Admin panel for managing all agencies

Rule: any new idea during the build goes into this list, not into the MVP.

---

## 8. Scope review

- [ ] Count the user stories (currently 26) and roughly estimate each (small = 2–4 h, medium = 1 evening + weekend block, large = several evenings)
- [ ] Check the total against your budget (~20–25 h/week)
- [ ] If it's too big, move items to Nice-to-have (first candidates: Feature 7 billing → simplify, or file previews)
- [ ] Re-read the scope as a foreign agency owner would: does it look like a real SaaS product?

---

## 9. Phase 2 sign-off

- [ ] Every must-have has a user story with acceptance criteria
- [ ] The "Not building" list is written
- [ ] Scope reviewed against time budget
- [ ] Scope frozen on: ____ / ____ / 2026

**Next:** Phase 3, design before you build (user flows, wireframes, ER design, then tech stack decisions).
