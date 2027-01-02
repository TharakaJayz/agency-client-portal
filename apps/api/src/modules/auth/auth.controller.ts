import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiGoneResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { AuthService } from './auth.service.js';
import { ResendVerificationDto } from './dto/resend-verification.dto.js';
import { SignupResponseDto } from './dto/signup-response.dto.js';
import { SignupDto } from './dto/signup.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';

const ONE_MINUTE_MS = 60 * 1000;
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

  /** T17 makes this also sign the person in, as the API contract says. */
  @Post('verify-email')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: ONE_MINUTE_MS, getTracker: () => 'everyone' } })
  @ApiOperation({ summary: 'Confirm an email address with the token from the emailed link' })
  @ApiNoContentResponse({ description: 'The email address is verified' })
  @ApiGoneResponse({ description: 'TOKEN_INVALID' })
  @ApiUnprocessableEntityResponse({ description: 'VALIDATION_FAILED' })
  @ApiTooManyRequestsResponse({ description: 'RATE_LIMITED' })
  verifyEmail(@Body() dto: VerifyEmailDto): Promise<void> {
    return this.auth.verifyEmail(dto);
  }

  /** Shared limit for the same reason as sign-up: it sends emails from our account. */
  @Post('resend-verification')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: ONE_HOUR_MS, getTracker: () => 'everyone' } })
  @ApiOperation({ summary: 'Email a new verify link, if the account exists and needs one' })
  @ApiAcceptedResponse({ description: 'Always the same, whether or not an email was sent' })
  @ApiUnprocessableEntityResponse({ description: 'VALIDATION_FAILED' })
  @ApiTooManyRequestsResponse({ description: 'RATE_LIMITED' })
  resendVerification(@Body() dto: ResendVerificationDto): Promise<void> {
    return this.auth.resendVerification(dto);
  }
}
