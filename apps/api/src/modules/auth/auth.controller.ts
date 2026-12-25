import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { AuthService } from './auth.service.js';
import { SignupResponseDto } from './dto/signup-response.dto.js';
import { SignupDto } from './dto/signup.dto.js';

const ONE_HOUR_MS = 60 * 60 * 1000;

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /**
   * One shared limit for all visitors, because each sign-up sends an email from our
   * Gmail account. T21 replaces it with limits per visitor.
   */
  @Post('signup')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: ONE_HOUR_MS, getTracker: () => 'everyone' } })
  @ApiOperation({ summary: 'Create an account and an agency, and email a verify link' })
  @ApiCreatedResponse({ type: SignupResponseDto })
  @ApiConflictResponse({ description: 'EMAIL_TAKEN' })
  @ApiUnprocessableEntityResponse({ description: 'VALIDATION_FAILED' })
  @ApiTooManyRequestsResponse({ description: 'RATE_LIMITED' })
  signup(@Body() dto: SignupDto): Promise<SignupResponseDto> {
    return this.auth.signup(dto);
  }
}
