import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  /**
   * Used by Cloud Run and the landing-page warm-up ping.
   * Deliberately makes no database call, so it answers instantly.
   */
  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
