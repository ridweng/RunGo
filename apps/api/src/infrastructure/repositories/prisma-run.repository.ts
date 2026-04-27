import { Injectable } from "@nestjs/common";
import type { RunRepositoryPort } from "../../application/ports/repositories";
import { PrismaService } from "../database/prisma/prisma.service";
import { toRunDto, toRunEntity } from "./mappers";

@Injectable()
export class PrismaRunRepository implements RunRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async start(input: { userId: string; cityId: string; startedAt: Date }) {
    const run = await this.prisma.run.create({
      data: {
        userId: input.userId,
        cityId: input.cityId,
        startedAt: input.startedAt,
      },
    });
    return toRunDto(run);
  }

  async findById(id: string) {
    const run = await this.prisma.run.findUnique({ where: { id } });
    return run ? toRunEntity(run) : null;
  }

  async finish(input: Parameters<RunRepositoryPort["finish"]>[0]) {
    const run = await this.prisma.run.update({
      where: { id: input.id },
      data: {
        endedAt: input.endedAt,
        distanceMeters: input.distanceMeters,
        durationSeconds: input.durationSeconds,
        averagePace: input.averagePace,
        gpsTrace: input.gpsTrace,
        status: "COMPLETED",
      },
    });
    return toRunDto(run);
  }

  async listForUser(userId: string) {
    const runs = await this.prisma.run.findMany({ where: { userId }, orderBy: { startedAt: "desc" } });
    return runs.map(toRunDto);
  }

  async listAll(page: number, pageSize: number) {
    const [total, runs] = await this.prisma.$transaction([
      this.prisma.run.count(),
      this.prisma.run.findMany({
        orderBy: { startedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { data: runs.map(toRunDto), page, pageSize, total };
  }
}
