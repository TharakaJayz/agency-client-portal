import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  /**
   * Used by Cloud Run and the landing-page warm-up ping.
   * Deliberately makes no database call, so it answers instantly.
   */
  @Get()
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: { status: { type: 'string', enum: ['ok'] } },
      required: ['status'],
    },
  })
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
