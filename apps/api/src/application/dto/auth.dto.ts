import { IsEmail, IsOptional, IsString, IsUUID, Length, Matches, Validate, ValidatorConstraint, type ValidatorConstraintInterface, type ValidationArguments } from "class-validator";

@ValidatorConstraint({ name: "passwordsMatch", async: false })
class PasswordsMatchConstraint implements ValidatorConstraintInterface {
  validate(confirmPassword: string, args: ValidationArguments) {
    return confirmPassword === (args.object as RegisterDto).password;
  }

  defaultMessage() {
    return "Password and confirm password must match";
  }
}

export class RegisterDto {
  @IsString()
  @Length(2, 80)
  name!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @Length(3, 24)
  @Matches(/^[a-zA-Z0-9_]+$/)
  username?: string;

  @IsString()
  @Length(10, 128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, {
    message: "Password must include uppercase, lowercase, number, and symbol",
  })
  password!: string;

  @IsString()
  @Validate(PasswordsMatchConstraint)
  confirmPassword!: string;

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

export class VerifyEmailDto {
  @IsString()
  @Length(32, 256)
  token!: string;
}

export class ResendVerificationEmailDto {
  @IsEmail()
  email!: string;
}

export class EmailVerificationStatusDto {
  @IsEmail()
  email!: string;
}
