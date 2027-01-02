import { HttpStatus, Injectable } from '@nestjs/common';

import { AppException } from '../../common/errors/app-exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { isUniqueViolation } from '../../common/errors/prisma-errors.js';
import { hashPassword, sha256 } from '../../common/utils/hashing.js';
import { generateToken } from '../../common/utils/tokens.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

import type { ResendVerificationDto } from './dto/resend-verification.dto.js';
import type { SignupResponseDto } from './dto/signup-response.dto.js';
import type { SignupDto } from './dto/signup.dto.js';
import type { VerifyEmailDto } from './dto/verify-email.dto.js';

const VERIFY_LINK_TTL_MS = 24 * 60 * 60 * 1000;
/** At most one verify email per account in this time, so nobody can flood an inbox. */
const RESEND_COOLDOWN_MS = 60 * 1000;

/** Accounts and sign-in (ADR-002). */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Creates a user with their own agency, then emails a verify link. No login yet. */
  async signup({ name, email, password, agencyName }: SignupDto): Promise<SignupResponseDto> {
    // Slow on purpose, so it runs before the transaction takes a database connection
    const passwordHash = await hashPassword(password);
    const token = generateToken();

    try {
      await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({ data: { name, email, passwordHash } });
        const agency = await tx.agency.create({ data: { name: agencyName } });
        await tx.membership.create({
          data: { userId: user.id, agencyId: agency.id, role: 'OWNER' },
        });
        await this.saveVerifyToken(tx, user.id, token);
      });
    } catch (error) {
      // The unique index decides, not a check beforehand: two sign-ups can race
      if (isUniqueViolation(error, 'users_email_key')) {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.EMAIL_TAKEN,
          'This email is already in use.',
        );
      }
      throw error;
    }

    // After the commit, so a link never points to an account that wasn't saved
    await this.notifications.sendVerifyEmail({ to: email, name, token });
    return { email };
  }

  /** Uses up the emailed link and marks its owner's email as verified. */
  async verifyEmail({ token }: VerifyEmailDto): Promise<void> {
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      // Check and mark in one statement: of two simultaneous clicks, only one gets the row
      const [link] = await tx.authToken.updateManyAndReturn({
        where: {
          tokenHash: sha256(token),
          type: 'EMAIL_VERIFY',
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
        select: { userId: true },
      });

      // One answer for unknown, used and expired links
      if (!link) {
        throw new AppException(
          HttpStatus.GONE,
          ErrorCode.TOKEN_INVALID,
          'This link is invalid or has expired.',
        );
      }

      await tx.user.update({ where: { id: link.userId }, data: { emailVerifiedAt: now } });
    });
  }

  /**
   * Replaces the verify link and emails the new one. Returns nothing in every case, so the
   * answer doesn't say whether the account exists, is verified, or was emailed just now.
   */
  async resendVerification({ email }: ResendVerificationDto): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerifiedAt) return;

    const token = generateToken();
    const replaced = await this.prisma.$transaction(async (tx) => {
      // One re-send at a time per user, or simultaneous requests would all pass the cooldown
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${user.id}, 0))`;

      const links = { userId: user.id, type: 'EMAIL_VERIFY' } as const;
      const recent = await tx.authToken.findFirst({
        where: { ...links, createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } },
      });
      if (recent) return false;

      await tx.authToken.updateMany({
        where: { ...links, usedAt: null },
        data: { usedAt: new Date() },
      });
      await this.saveVerifyToken(tx, user.id, token);
      return true;
    });

    if (replaced) {
      await this.notifications.sendVerifyEmail({ to: user.email, name: user.name, token });
    }
  }

  /** Stores only the hash: a leaked database can't be used to verify anyone. */
  private async saveVerifyToken(
    tx: Prisma.TransactionClient,
    userId: string,
    token: string,
  ): Promise<void> {
    await tx.authToken.create({
      data: {
        userId,
        type: 'EMAIL_VERIFY',
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + VERIFY_LINK_TTL_MS),
      },
    });
  }
}
