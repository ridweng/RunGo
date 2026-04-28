import { ConflictError } from "../src/application/errors";
import { ListTeamInvitesUseCase, RespondTeamInviteUseCase, SendTeamInviteUseCase } from "../src/application/use-cases/team-invite.use-cases";

const inviter = {
  id: "user-1",
  email: "captain@example.com",
  name: "Captain Runner",
  username: "captain",
  role: "USER" as const,
  country: "United Kingdom",
  city: "London",
  languagePreference: "en" as const,
  teamId: "team-1",
  passwordHash: "hash",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastLoginAt: null,
  isActive: true,
  emailVerified: true,
  emailVerifiedAt: new Date(),
  emailVerificationTokenHash: null,
  emailVerificationTokenExpiresAt: null,
};

const invite = {
  id: "invite-1",
  teamId: "team-1",
  teamName: "Neon Striders",
  teamColor: "#B9F227",
  invitedByUserId: "user-1",
  invitedByName: "Captain Runner",
  invitedEmail: "new@example.com",
  invitedUserId: null,
  status: "PENDING" as const,
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  acceptedAt: null,
  declinedAt: null,
  createdAt: new Date().toISOString(),
};

describe("Team invite use cases", () => {
  it("creates an invite and sends email", async () => {
    const users = { findById: jest.fn().mockResolvedValue(inviter), findByEmail: jest.fn().mockResolvedValue(null) };
    const teams = { findById: jest.fn().mockResolvedValue({ id: "team-1", name: "Neon Striders", color: "#B9F227", city: "London", country: "United Kingdom" }) };
    const invites = { findActivePending: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue(invite) };
    const mail = { sendTeamInvite: jest.fn() };
    const hasher = { secureHash: jest.fn(() => "token-hash") };
    const useCase = new SendTeamInviteUseCase(users as never, teams as never, invites as never, mail as never, hasher as never, "http://localhost:3001");

    await expect(useCase.execute({ userId: "user-1", email: "new@example.com" })).resolves.toEqual(invite);
    expect(invites.create).toHaveBeenCalledWith(expect.objectContaining({ invitedEmail: "new@example.com", teamId: "team-1" }));
    expect(mail.sendTeamInvite).toHaveBeenCalledWith(expect.objectContaining({ to: "new@example.com", teamName: "Neon Striders" }));
  });

  it("prevents duplicate pending invites", async () => {
    const useCase = new SendTeamInviteUseCase(
      { findById: jest.fn().mockResolvedValue(inviter), findByEmail: jest.fn() } as never,
      { findById: jest.fn().mockResolvedValue({ id: "team-1", name: "Neon Striders" }) } as never,
      { findActivePending: jest.fn().mockResolvedValue(invite) } as never,
      { sendTeamInvite: jest.fn() } as never,
      { secureHash: jest.fn() } as never,
      "http://localhost:3001",
    );

    await expect(useCase.execute({ userId: "user-1", email: "new@example.com" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("lists sent and received invitations", async () => {
    const invites = {
      listSent: jest.fn().mockResolvedValue([invite]),
      listReceived: jest.fn().mockResolvedValue([invite]),
    };
    const useCase = new ListTeamInvitesUseCase({ findById: jest.fn().mockResolvedValue(inviter) } as never, invites as never);

    await expect(useCase.sent("user-1")).resolves.toEqual([invite]);
    await expect(useCase.received("user-1")).resolves.toEqual([invite]);
  });

  it("accepts and declines pending invitations", async () => {
    const users = { findById: jest.fn().mockResolvedValue({ ...inviter, id: "user-2", email: "new@example.com" }), updateProfile: jest.fn() };
    const invites = {
      findPendingForUser: jest.fn().mockResolvedValue(invite),
      accept: jest.fn().mockResolvedValue({ ...invite, status: "ACCEPTED" }),
      decline: jest.fn().mockResolvedValue({ ...invite, status: "DECLINED" }),
    };
    const useCase = new RespondTeamInviteUseCase(users as never, invites as never, { sendTeamInviteAccepted: jest.fn() } as never);

    await expect(useCase.accept("user-2", "invite-1")).resolves.toEqual(expect.objectContaining({ status: "ACCEPTED" }));
    expect(users.updateProfile).toHaveBeenCalledWith("user-2", { teamId: "team-1" });
    await expect(useCase.decline("user-2", "invite-1")).resolves.toEqual(expect.objectContaining({ status: "DECLINED" }));
  });
});
