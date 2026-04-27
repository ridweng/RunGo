import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../database/prisma/prisma.service";
import type { MetricsRepositoryPort } from "../../application/ports/repositories";

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

@Injectable()
export class PrismaMetricsRepository implements MetricsRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const [users, activeUsers, dailyActive, weeklyActive, monthlyActive, runsStarted, runsCompleted, territoriesConquered, appOpens, teamLeaderboard] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { isActive: true } }),
        this.distinctActiveUsers(daysAgo(1)),
        this.distinctActiveUsers(daysAgo(7)),
        this.distinctActiveUsers(daysAgo(30)),
        this.prisma.usageEvent.count({ where: { type: "RUN_STARTED" } }),
        this.prisma.run.count({ where: { status: "COMPLETED" } }),
        this.prisma.conquest.count({ where: { territoryId: { not: null } } }),
        this.prisma.usageEvent.count({ where: { type: "APP_OPEN" } }),
        this.teamLeaderboard(),
      ]);

    return {
      users,
      activeUsers,
      dailyActiveUsers: dailyActive,
      weeklyActiveUsers: weeklyActive,
      monthlyActiveUsers: monthlyActive,
      runsStarted,
      runsCompleted,
      territoriesConquered,
      appOpens,
      teamLeaderboard,
    };
  }

  async usageByCountry() {
    const groups = await this.prisma.usageEvent.groupBy({
      by: ["country"],
      where: { country: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { country: "desc" } },
    });
    return groups.map((group) => ({ label: group.country ?? "Unknown", value: group._count._all }));
  }

  async usageByCity() {
    const groups = await this.prisma.usageEvent.groupBy({
      by: ["city"],
      where: { city: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { city: "desc" } },
    });
    return groups.map((group) => ({ label: group.city ?? "Unknown", value: group._count._all }));
  }

  async record(input: Parameters<MetricsRepositoryPort["record"]>[0]) {
    const data: Prisma.UsageEventUncheckedCreateInput = {
      type: input.type,
      ...(input.userId ? { userId: input.userId } : {}),
      ...(input.country ? { country: input.country } : {}),
      ...(input.city ? { city: input.city } : {}),
      ...(input.metadata ? { metadata: input.metadata as Prisma.InputJsonObject } : {}),
    };
    await this.prisma.usageEvent.create({
      data,
    });
  }

  private async distinctActiveUsers(since: Date) {
    const users = await this.prisma.usageEvent.findMany({
      where: { createdAt: { gte: since }, userId: { not: null } },
      select: { userId: true },
      distinct: ["userId"],
    });
    return users.length;
  }

  private async teamLeaderboard() {
    const teams = await this.prisma.team.findMany({
      include: {
        _count: { select: { territories: true } },
        conquests: { select: { trailId: true, runId: true } },
      },
    });

    return teams
      .map((team) => {
        const trails = new Set(team.conquests.map((conquest) => conquest.trailId).filter(Boolean)).size;
        const runs = new Set(team.conquests.map((conquest) => conquest.runId)).size;
        return {
          teamId: team.id,
          name: team.name,
          color: team.color,
          city: team.city,
          country: team.country,
          territories: team._count.territories,
          trails,
          runs,
          score: team._count.territories * 100 + trails * 50 + runs * 10,
        };
      })
      .sort((a, b) => b.score - a.score);
  }
}
