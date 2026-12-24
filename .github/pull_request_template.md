## What and why

<!-- One feature or user story per PR. Link the issue: "closes #12". -->

## Checklist

- [ ] Linked to a user story (US-xx) or issue
- [ ] Tenant-scoped (`TenantPrisma`) and role-checked
- [ ] DTO validation + Swagger decorators
- [ ] Tests: happy path, 403, cross-tenant 404, 422
- [ ] Loading, empty and error states in the UI
- [ ] No secrets, `console.log` or `any`
- [ ] API client regenerated if the API changed (`pnpm api:client`)
