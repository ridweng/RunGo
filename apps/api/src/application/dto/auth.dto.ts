import { IsEmail, IsOptional, IsString, IsUUID, Length, Matches } from "class-validator";

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Length(3, 24)
  @Matches(/^[a-zA-Z0-9_]+$/)
  username!: string;

  @IsString()
  @Length(10, 128)
  password!: string;

  @IsString()
  @Length(2, 80)
  country!: string;

  @IsString()
  @Length(2, 80)
  city!: string;

  @IsOptional()
  @IsUUID()
  teamId?: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Length(10, 128)
  password!: string;
}

export class RefreshDto {
  @IsString()
  refreshToken!: string;
}
