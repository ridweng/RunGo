import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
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
        locationSource: "REAL",
        isDevSimulated: false,
      },
    });
    return toRunDto(run);
  }

  async findById(id: string) {
    const run = await this.prisma.run.findUnique({ where: { id } });
    return run ? toRunEntity(run) : null;
  }

  async finish(input: Parameters<RunRepositoryPort["finish"]>[0]) {
    const result = await this.prisma.run.updateMany({
      where: { id: input.id, status: "STARTED" },
      data: {
        endedAt: input.endedAt,
        distanceMeters: input.distanceMeters,
        durationSeconds: input.durationSeconds,
        averagePace: input.averagePace,
        gpsTrace: input.gpsTrace,
        status: "COMPLETED",
        locationSource: input.locationSource ?? "REAL",
        isDevSimulated: input.isDevSimulated ?? false,
      },
    });
    if (result.count !== 1) throw new Error("RUN_ALREADY_FINISHED");
    const run = await this.prisma.run.findUniqueOrThrow({
      where: { id: input.id },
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

  async importHealthWorkout(input: Parameters<RunRepositoryPort["importHealthWorkout"]>[0]) {
    const data: Prisma.RunUncheckedCreateInput = {
      userId: input.userId,
      cityId: input.cityId,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      distanceMeters: input.distanceMeters,
      durationSeconds: input.durationSeconds,
      averagePace: input.averagePace,
      gpsTrace: input.gpsTrace,
      status: "COMPLETED",
      externalProvider: input.externalProvider,
      externalWorkoutId: input.externalWorkoutId,
      externalSyncStatus: "IMPORTED",
      importedFromHealthAt: input.importedFromHealthAt,
      ...(input.heartRateAvg != null ? { heartRateAvg: input.heartRateAvg } : {}),
      ...(input.heartRateMax != null ? { heartRateMax: input.heartRateMax } : {}),
      ...(input.caloriesBurned != null ? { caloriesBurned: input.caloriesBurned } : {}),
      ...(input.steps != null ? { steps: input.steps } : {}),
      ...(input.sourceDevice ? { sourceDevice: input.sourceDevice } : {}),
    };
    const run = await this.prisma.run.create({ data });
    return toRunDto(run);
  }

  async updateHealthMetadata(id: string, userId: string, input: Parameters<RunRepositoryPort["updateHealthMetadata"]>[2]) {
    const data: Prisma.RunUncheckedUpdateInput = {};
    if (input.externalProvider !== undefined) data.externalProvider = input.externalProvider;
    if (input.externalWorkoutId !== undefined) data.externalWorkoutId = input.externalWorkoutId;
    if (input.externalSyncStatus !== undefined) data.externalSyncStatus = input.externalSyncStatus;
    if (input.syncedToHealthAt !== undefined) data.syncedToHealthAt = input.syncedToHealthAt;
    if (input.importedFromHealthAt !== undefined) data.importedFromHealthAt = input.importedFromHealthAt;
    if (input.heartRateAvg !== undefined) data.heartRateAvg = input.heartRateAvg;
    if (input.heartRateMax !== undefined) data.heartRateMax = input.heartRateMax;
    if (input.caloriesBurned !== undefined) data.caloriesBurned = input.caloriesBurned;
    if (input.steps !== undefined) data.steps = input.steps;
    if (input.sourceDevice !== undefined) data.sourceDevice = input.sourceDevice;

    const run = await this.prisma.run.update({
      where: { id, userId },
      data,
    });
    return toRunDto(run);
  }
}
