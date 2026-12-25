import { Injectable } from '@nestjs/common';

import type { SignupResponseDto } from './dto/signup-response.dto.js';
import type { SignupDto } from './dto/signup.dto.js';

/**
 * Accounts and sign-in (ADR-002).
 * Requirements: docs/learning/tasks/T15-signup.md (local) and test/auth-signup.e2e-spec.ts.
 */
@Injectable()
export class AuthService {
  /** TODO(you): implement, and remove the `_` prefix. */
  signup(_dto: SignupDto): Promise<SignupResponseDto> {
    throw new Error('Not implemented');
  }
}
