import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

/** Body of `POST /auth/signup`. Strings are trimmed before this runs, except the password. */
export class SignupDto {
  @ApiProperty({ example: 'Maya Perera', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'maya@example.com', format: 'email', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'correct horse battery', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128) // argon2 is slow on purpose: don't let anyone send it megabytes
  password!: string;

  @ApiProperty({ example: 'Bright Studio', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  agencyName!: string;
}
