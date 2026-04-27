import { Injectable } from "@nestjs/common";
import type { TeamRepositoryPort } from "../../application/ports/repositories";
import { PrismaService } from "../database/prisma/prisma.service";
import { toTeamDto } from "./mappers";

@Injectable()
export class PrismaTeamRepository implements TeamRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const teams = await this.prisma.team.findMany({ orderBy: [{ country: "asc" }, { city: "asc" }, { name: "asc" }] });
    return teams.map(toTeamDto);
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
