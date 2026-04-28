import { IsEmail } from "class-validator";

export class CreateTeamInviteDto {
  @IsEmail()
  email!: string;
}
