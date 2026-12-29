import { ApiProperty } from '@nestjs/swagger';

/** Where the verify link was sent. The person isn't signed in yet. */
export class SignupResponseDto {
  @ApiProperty({ example: 'maya@example.com' })
  email!: string;
}
