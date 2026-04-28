import { IsOptional, IsString, IsUUID, Length, Matches } from "class-validator";

export class UpdateMeDto {
  @IsOptional()
  @IsString()
  @Length(3, 24)
  @Matches(/^[a-zA-Z0-9_]+$/)
  username?: string;

  @IsOptional()
  @IsString()
  @Length(2, 80)
  country?: string;

  @IsOptional()
  @IsString()
  @Length(2, 80)
  city?: string;

  @IsOptional()
  @IsUUID()
  teamId?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(en|es)$/)
  languagePreference?: "en" | "es";
}
