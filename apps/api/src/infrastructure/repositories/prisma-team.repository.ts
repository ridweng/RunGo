import { Injectable } from "@nestjs/common";
import type { TeamInviteRepositoryPort, TeamRepositoryPort } from "../../application/ports/repositories";
import { PrismaService } from "../database/prisma/prisma.service";
import { toTeamDto, toTeamInviteDto } from "./mappers";

@Injectable()
export class PrismaTeamRepository implements TeamRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const teams = await this.prisma.team.findMany({ orderBy: [{ country: "asc" }, { city: "asc" }, { name: "asc" }] });
    return teams.map(toTeamDto);
  }

  async findById(id: string) {
    const team = await this.prisma.team.findUnique({ where: { id } });
    return team ? toTeamDto(team) : null;
  }

  async findDefault(city: string, country: string) {
    const team = await this.prisma.team.findFirst({
      where: {
        city: { equals: city, mode: "insensitive" },
        country: { equals: country, mode: "insensitive" },
      },
      orderBy: { createdAt: "asc" },
    });
    return team ? toTeamDto(team) : null;
  }

  async leaderboard() {
    const teams = await this.prisma.team.findMany({
      include: {
        _count: {
          select: { territories: true, conquests: true },
        },
        conquests: {
          select: { trailId: true, runId: true },
        },
      },
      orderBy: [{ country: "asc" }, { city: "asc" }, { name: "asc" }],
    });

    return teams
      .map((team) => {
        const trails = new Set(team.conquests.map((conquest) => conquest.trailId).filter(Boolean)).size;
        const runs = new Set(team.conquests.map((conquest) => conquest.runId)).size;
        const score = team._count.territories * 100 + trails * 50 + runs * 10;
        return {
          teamId: team.id,
          name: team.name,
          color: team.color,
          city: team.city,
          country: team.country,
          territories: team._count.territories,
          trails,
          runs,
          score,
        };
      })
      .sort((a, b) => b.score - a.score);
  }
}

const inviteInclude = {
  team: true,
  invitedByUser: { select: { id: true, name: true, username: true } },
} as const;

@Injectable()
export class PrismaTeamInviteRepository implements TeamInviteRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: Parameters<TeamInviteRepositoryPort["create"]>[0]) {
    const invite = await this.prisma.teamInvite.create({
      data: {
        teamId: input.teamId,
        invitedByUserId: input.invitedByUserId,
        invitedEmail: input.invitedEmail,
        invitedUserId: input.invitedUserId ?? null,
        expiresAt: input.expiresAt,
        tokenHash: input.tokenHash ?? null,
      },
      include: inviteInclude,
    });
    return toTeamInviteDto(invite);
  }

  async findActivePending(teamId: string, invitedEmail: string) {
    const invite = await this.prisma.teamInvite.findFirst({
      where: { teamId, invitedEmail, status: "PENDING", expiresAt: { gt: new Date() } },
      include: inviteInclude,
    });
    return invite ? toTeamInviteDto(invite) : null;
  }

  async listSent(userId: string) {
    const invites = await this.prisma.teamInvite.findMany({
      where: { invitedByUserId: userId },
      include: inviteInclude,
      orderBy: { createdAt: "desc" },
    });
    return invites.map(toTeamInviteDto);
  }

  async listReceived(email: string, userId: string) {
    const invites = await this.prisma.teamInvite.findMany({
      where: {
        OR: [{ invitedEmail: email }, { invitedUserId: userId }],
      },
      include: inviteInclude,
      orderBy: { createdAt: "desc" },
    });
    return invites.map(toTeamInviteDto);
  }

  async findPendingForUser(id: string, email: string, userId: string) {
    const invite = await this.prisma.teamInvite.findFirst({
      where: {
        id,
        status: "PENDING",
        expiresAt: { gt: new Date() },
        OR: [{ invitedEmail: email }, { invitedUserId: userId }],
      },
      include: inviteInclude,
    });
    return invite ? toTeamInviteDto(invite) : null;
  }

  async accept(id: string, userId: string) {
    const invite = await this.prisma.teamInvite.update({
      where: { id },
      data: { status: "ACCEPTED", invitedUserId: userId, acceptedAt: new Date() },
      include: inviteInclude,
    });
    return toTeamInviteDto(invite);
  }

  async decline(id: string, userId: string) {
    const invite = await this.prisma.teamInvite.update({
      where: { id },
      data: { status: "DECLINED", invitedUserId: userId, declinedAt: new Date() },
      include: inviteInclude,
    });
    return toTeamInviteDto(invite);
  }
}
