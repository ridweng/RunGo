import { randomBytes } from "node:crypto";
import type { TeamInviteDto, UUID } from "@rungo/types";
import { normalizeEmail } from "../../domain/value-objects/email";
import { ConflictError, NotFoundError, UnauthorizedError } from "../errors";
import type { MailPort } from "../ports/mail";
import type { TeamInviteRepositoryPort, TeamRepositoryPort, UserRepositoryPort } from "../ports/repositories";
import type { PasswordHasherPort } from "../ports/security";

const INVITE_TTL_DAYS = 14;

export class SendTeamInviteUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly teams: TeamRepositoryPort,
    private readonly invites: TeamInviteRepositoryPort,
    private readonly mail: MailPort,
    private readonly hasher: PasswordHasherPort,
    private readonly appPublicUrl: string,
  ) {}

  async execute(input: { userId: UUID; email: string }): Promise<TeamInviteDto> {
    const inviter = await this.users.findById(input.userId);
    if (!inviter || !inviter.teamId) throw new UnauthorizedError("Join a team before sending invites");
    const team = await this.teams.findById(inviter.teamId);
    if (!team) throw new NotFoundError("Team not found");

    const invitedEmail = normalizeEmail(input.email);
    if (invitedEmail === inviter.email) throw new ConflictError("You cannot invite yourself");
    const duplicate = await this.invites.findActivePending(team.id, invitedEmail);
    if (duplicate) throw new ConflictError("There is already a pending invite for this email");

    const invitedUser = await this.users.findByEmail(invitedEmail);
    const invite = await this.invites.create({
      teamId: team.id,
      invitedByUserId: inviter.id,
      invitedEmail,
      invitedUserId: invitedUser?.id ?? null,
      expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60_000),
      tokenHash: this.hasher.secureHash(randomBytes(32).toString("base64url")),
    });

    await this.mail.sendTeamInvite({
      to: invitedEmail,
      invitedByName: inviter.name || inviter.username,
      teamName: team.name,
      appUrl: this.appPublicUrl,
      expiresInDays: INVITE_TTL_DAYS,
    });

    return invite;
  }
}

export class ListTeamInvitesUseCase {
  constructor(private readonly users: UserRepositoryPort, private readonly invites: TeamInviteRepositoryPort) {}

  async sent(userId: UUID) {
    return this.invites.listSent(userId);
  }

  async received(userId: UUID) {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedError();
    return this.invites.listReceived(user.email, user.id);
  }
}

export class RespondTeamInviteUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly invites: TeamInviteRepositoryPort,
    private readonly mail: MailPort,
  ) {}

  async accept(userId: UUID, inviteId: UUID): Promise<TeamInviteDto> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedError();
    const invite = await this.invites.findPendingForUser(inviteId, user.email, user.id);
    if (!invite) throw new NotFoundError("Invite not found");
    const accepted = await this.invites.accept(invite.id, user.id);
    await this.users.updateProfile(user.id, { teamId: invite.teamId });
    await this.mail.sendTeamInviteAccepted({
      to: user.email,
      invitedName: user.name || user.username,
      teamName: invite.teamName,
    });
    return accepted;
  }

  async decline(userId: UUID, inviteId: UUID): Promise<TeamInviteDto> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedError();
    const invite = await this.invites.findPendingForUser(inviteId, user.email, user.id);
    if (!invite) throw new NotFoundError("Invite not found");
    return this.invites.decline(invite.id, user.id);
  }
}
