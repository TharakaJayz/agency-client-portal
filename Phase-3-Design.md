# Phase 3: Design before you build

**Project:** Agency client portal (personal showcase project)
**Goal of this phase:** design every part that is expensive to change later, before writing code.
**Time box:** about 2 weeks (weeks 2 to 3)
**Input:** [Phase-2-MVP-Scope.md](Phase-2-MVP-Scope.md) (26 must-have user stories)
**Output:** the design pack in [docs/design/](docs/design/README.md)

---

## 1. Agreed choices

| Topic | Choice |
| --- | --- |
| Diagrams (flows, ER, architecture) | draw.io (`.drawio` files in the repo, edited in VS Code) |
| Wireframes | Clickable low-fi HTML pages in the repo |
| Frontend | Next.js (App Router) + TypeScript |
| Backend | Separate NestJS + TypeScript REST API |
| Repo | Monorepo (web + api + shared packages) |

## 2. How we work

1. Do **one step**, then stop for review.
2. Review the output, give feedback, fix, and repeat until it's approved.
3. Tick the step off here, then start the next step.

---

## 3. Steps

- [x] **Step 0: Setup.** Tracker, `docs/design/` folders, Draw.io extension installed in VS Code
- [x] **Step 1: User flows.** [user-flows.drawio](docs/design/01-user-flows/): onboarding, posting an update, client approval, plus secondary flows
- [x] **Step 2: Wireframes.** [02-wireframes/index.html](docs/design/02-wireframes/): every screen, clickable, phone-friendly
- [x] **Step 3: ER design.** [er-diagram.drawio + data-dictionary.md](docs/design/03-data-model/)
- [x] **Step 4: Architecture and tech stack.** [architecture.drawio + tech-stack.md](docs/design/04-architecture/)
- [ ] **Step 4b: NestJS learning spike.** 1–2 evenings, a throwaway project outside this repo
- [x] **Step 5: Key decisions.** [decision-log.md](docs/design/05-decisions/): auth, multi-tenancy, hosting, database, payments, file storage, email
- [x] **Step 6: API contract.** [api-contract.md](docs/design/06-api/): endpoints, shapes, roles
- [x] **Step 7: Folder structure and conventions.** [07-conventions/](docs/design/07-conventions/)
- [x] **Step 8: Design pack review.** Traceability check and sign-off

---

## 4. Phase 3 sign-off

- [ ] Every .drawio file opens without errors and has an exported PNG
- [ ] Wireframes: every link works and the main screens are usable at phone width
- [ ] Every user story (US-01 to US-26) maps to a flow or screen, an entity and an endpoint
- [ ] Every key decision is recorded with its "why" and the alternatives considered
- [x] Design signed off on: 19 / 12 / 2026

**Next:** Phase 4, build.
