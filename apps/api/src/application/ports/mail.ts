export type SendEmailVerificationInput = {
  to: string;
  username: string;
  verificationUrl: string;
  expiresInMinutes: number;
};

export type SendTeamInviteInput = {
  to: string;
  invitedByName: string;
  teamName: string;
  appUrl: string;
  expiresInDays: number;
};

export type SendTeamInviteAcceptedInput = {
  to: string;
  invitedName: string;
  teamName: string;
};

export interface MailPort {
  sendEmailVerification(input: SendEmailVerificationInput): Promise<void>;
  sendTeamInvite(input: SendTeamInviteInput): Promise<void>;
  sendTeamInviteAccepted(input: SendTeamInviteAcceptedInput): Promise<void>;
}
