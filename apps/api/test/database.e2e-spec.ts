import {
  makeAgencyWithOwner,
  makeClientCompany,
  makeMember,
  makeProject,
  makeUser,
} from './factories/index.js';
import type { TestApp } from './helpers/app.js';
import { createTestApp } from './helpers/app.js';
import { truncateAll } from './helpers/db.js';

/** Proves the test setup works and the schema's database rules hold. */
describe('Test database and schema rules (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });

  beforeEach(async () => {
    await truncateAll(t.prisma);
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('runs against the *_test database', async () => {
    const [row] = await t.prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
    expect(row?.db).toMatch(/_test$/);
  });

  it('factories build a connected agency, client and project', async () => {
    const { agency, owner } = await makeAgencyWithOwner(t.prisma);
    const company = await makeClientCompany(t.prisma, agency.id);
    const project = await makeProject(t.prisma, {
      agencyId: agency.id,
      clientCompanyId: company.id,
      createdById: owner.id,
    });
    expect(project).toMatchObject({ agencyId: agency.id, status: 'NOT_STARTED', archivedAt: null });
  });

  it('truncateAll empties the tables', async () => {
    await makeAgencyWithOwner(t.prisma);
    await truncateAll(t.prisma);
    expect(await t.prisma.agency.count()).toBe(0);
    expect(await t.prisma.user.count()).toBe(0);
  });

  it('treats emails case-insensitively (citext)', async () => {
    await makeUser(t.prisma, { email: 'Sam@Example.test' });
    await expect(makeUser(t.prisma, { email: 'sam@example.test' })).rejects.toThrow();
  });

  it('allows only one pending invite per email, but a new one after cancelling', async () => {
    const { agency, owner } = await makeAgencyWithOwner(t.prisma);
    const invite = (tokenHash: string) =>
      t.prisma.invite.create({
        data: {
          agencyId: agency.id,
          email: 'new@example.test',
          role: 'STAFF',
          tokenHash,
          invitedById: owner.id,
          expiresAt: new Date(Date.now() + 86_400_000),
        },
      });

    const first = await invite('hash-1');
    await expect(invite('hash-2')).rejects.toThrow();
    await t.prisma.invite.update({ where: { id: first.id }, data: { cancelledAt: new Date() } });
    await expect(invite('hash-3')).resolves.toBeDefined();
  });

  it('requires a client company for client members only (CHECK)', async () => {
    const { agency } = await makeAgencyWithOwner(t.prisma);
    await expect(makeMember(t.prisma, agency.id, 'CLIENT')).rejects.toThrow();
    const company = await makeClientCompany(t.prisma, agency.id);
    await expect(makeMember(t.prisma, agency.id, 'STAFF', company.id)).rejects.toThrow();
    await expect(makeMember(t.prisma, agency.id, 'CLIENT', company.id)).resolves.toBeDefined();
  });

  it('requires a note when changes are requested (CHECK)', async () => {
    const { agency, owner } = await makeAgencyWithOwner(t.prisma);
    const company = await makeClientCompany(t.prisma, agency.id);
    const project = await makeProject(t.prisma, {
      agencyId: agency.id,
      clientCompanyId: company.id,
      createdById: owner.id,
    });
    await expect(
      t.prisma.update.create({
        data: {
          agencyId: agency.id,
          projectId: project.id,
          authorId: owner.id,
          title: 'Homepage',
          body: 'First draft',
          approvalStatus: 'CHANGES_REQUESTED',
        },
      }),
    ).rejects.toThrow();
  });
});
