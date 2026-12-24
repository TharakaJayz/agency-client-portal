/**
 * Test data builders. Each one creates a valid row with sensible defaults; pass
 * overrides for what the test cares about. Unique values use a counter so
 * tests never collide.
 *
 * Grows with the features: invites, updates, files... are added in their tasks.
 */
import type { Prisma, Role } from '../../src/generated/prisma/client.js';
import type { PrismaService } from '../../src/infra/prisma/prisma.service.js';

let counter = 0;
const next = () => ++counter;

/** Placeholder until real hashing exists (T13). Never a usable password. */
const FAKE_PASSWORD_HASH = '$argon2id$test-only$not-a-real-hash';

export function makeUser(prisma: PrismaService, overrides: Partial<Prisma.UserCreateInput> = {}) {
  const n = next();
  return prisma.user.create({
    data: {
      email: `user${n}@example.test`,
      name: `User ${n}`,
      passwordHash: FAKE_PASSWORD_HASH,
      emailVerifiedAt: new Date(),
      ...overrides,
    },
  });
}

export function makeAgency(
  prisma: PrismaService,
  overrides: Partial<Prisma.AgencyCreateInput> = {},
) {
  return prisma.agency.create({ data: { name: `Agency ${next()}`, ...overrides } });
}

/** A user who belongs to the agency with the given role. Clients need a company. */
export async function makeMember(
  prisma: PrismaService,
  agencyId: string,
  role: Role,
  clientCompanyId?: string,
) {
  const user = await makeUser(prisma);
  const membership = await prisma.membership.create({
    data: { agencyId, userId: user.id, role, clientCompanyId: clientCompanyId ?? null },
  });
  return { user, membership };
}

/** An agency with its owner: the starting point of most tests. */
export async function makeAgencyWithOwner(prisma: PrismaService) {
  const agency = await makeAgency(prisma);
  const { user: owner } = await makeMember(prisma, agency.id, 'OWNER');
  return { agency, owner };
}

export function makeClientCompany(prisma: PrismaService, agencyId: string, name?: string) {
  return prisma.clientCompany.create({ data: { agencyId, name: name ?? `Client ${next()}` } });
}

export function makeProject(
  prisma: PrismaService,
  args: { agencyId: string; clientCompanyId: string; createdById: string; name?: string },
) {
  return prisma.project.create({
    data: {
      agencyId: args.agencyId,
      clientCompanyId: args.clientCompanyId,
      createdById: args.createdById,
      name: args.name ?? `Project ${next()}`,
    },
  });
}
