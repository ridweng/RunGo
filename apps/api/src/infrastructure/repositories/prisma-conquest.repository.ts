import { Injectable } from "@nestjs/common";
import type { ConquestRepositoryPort } from "../../application/ports/repositories";
import { PrismaService } from "../database/prisma/prisma.service";
import { toConquestDto } from "./mappers";

@Injectable()
export class PrismaConquestRepository implements ConquestRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async createMany(input: Parameters<ConquestRepositoryPort["createMany"]>[0]) {
    const trailCreates = input.trailIds.map((trailId) =>
      this.prisma.conquest.create({
        data: {
          userId: input.userId,
          teamId: input.teamId,
          runId: input.runId,
          cityId: input.cityId,
          country: input.country,
          trailId,
        },
      }),
    );
    const territoryCreates = input.territoryIds.map((territoryId) =>
      this.prisma.conquest.create({
        data: {
          userId: input.userId,
          teamId: input.teamId,
          runId: input.runId,
          cityId: input.cityId,
          country: input.country,
          territoryId,
        },
      }),
    );

    const conquests = await this.prisma.$transaction([...trailCreates, ...territoryCreates]);
    return conquests.map(toConquestDto);
  }

  async listForUser(userId: string) {
    const conquests = await this.prisma.conquest.findMany({ where: { userId }, orderBy: { conqueredAt: "desc" } });
    return conquests.map(toConquestDto);
  }

  async listForTeam(teamId: string) {
    const conquests = await this.prisma.conquest.findMany({ where: { teamId }, orderBy: { conqueredAt: "desc" } });
    return conquests.map(toConquestDto);
  }

  async listForTerritory(territoryId: string) {
    const conquests = await this.prisma.conquest.findMany({ where: { territoryId }, orderBy: { conqueredAt: "desc" } });
    return conquests.map(toConquestDto);
  }

  async listAll(page: number, pageSize: number) {
    const [total, conquests] = await this.prisma.$transaction([
      this.prisma.conquest.count(),
      this.prisma.conquest.findMany({
        orderBy: { conqueredAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { data: conquests.map(toConquestDto), page, pageSize, total };
  }
}
