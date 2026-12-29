import { HttpStatus, Injectable } from '@nestjs/common';

import { AppException } from '../../common/errors/app-exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { isUniqueViolation } from '../../common/errors/prisma-errors.js';
import { hashPassword, sha256 } from '../../common/utils/hashing.js';
import { generateToken } from '../../common/utils/tokens.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

import type { SignupResponseDto } from './dto/signup-response.dto.js';
import type { SignupDto } from './dto/signup.dto.js';

const VERIFY_LINK_TTL_MS = 24 * 60 * 60 * 1000;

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
        await tx.authToken.create({
          data: {
            userId: user.id,
            type: 'EMAIL_VERIFY',
            tokenHash: sha256(token),
            expiresAt: new Date(Date.now() + VERIFY_LINK_TTL_MS),
          },
        });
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
}
