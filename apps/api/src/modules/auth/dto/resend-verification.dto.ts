import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';

/** Body of `POST /auth/resend-verification`. */
export class ResendVerificationDto {
  @ApiProperty({ example: 'maya@example.com', format: 'email', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email!: string;
}
