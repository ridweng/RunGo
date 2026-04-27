import { Injectable } from "@nestjs/common";
import type { HealthProviderDto } from "@rungo/types";
import type { HealthRepositoryPort } from "../../../application/ports/repositories";
import { PrismaService } from "../../database/prisma/prisma.service";
import { toHealthConnectionDto, toHealthSyncLogDto } from "../mappers";

const providers: HealthProviderDto[] = [
  {
    provider: "APPLE_HEALTH",
    displayName: "Apple Health",
    platform: "ios",
    supportsRead: true,
    supportsWrite: true,
    supportsRoute: true,
    supportsHeartRate: true,
    supportsCalories: true,
    supportsSteps: true,
  },
  {
    provider: "ANDROID_HEALTH_CONNECT",
    displayName: "Android Health Connect",
    platform: "android",
    supportsRead: true,
    supportsWrite: true,
    supportsRoute: true,
    supportsHeartRate: true,
    supportsCalories: true,
    supportsSteps: true,
  },
  ...(["GARMIN", "FITBIT", "STRAVA", "POLAR", "SUUNTO", "COROS", "WAHOO"] as const).map((provider) => ({
    provider,
    displayName: provider
      .toLowerCase()
      .split("_")
      .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
      .join(" "),
    platform: "external" as const,
    supportsRead: false,
    supportsWrite: false,
    supportsRoute: false,
    supportsHeartRate: false,
    supportsCalories: false,
    supportsSteps: false,
    futureProvider: true,
  })),
];

@Injectable()
export class PrismaHealthRepository implements HealthRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async providers() {
    return providers;
  }

  async status(userId: string) {
    const connections = await this.prisma.healthConnection.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });

    return {
      providers,
      connections: connections.map(toHealthConnectionDto),
    };
  }

  async connect(input: Parameters<HealthRepositoryPort["connect"]>[0]) {
    const connection = await this.prisma.healthConnection.upsert({
      where: { userId_provider: { userId: input.userId, provider: input.provider } },
      create: {
        userId: input.userId,
        provider: input.provider,
        platform: input.platform,
        permissionsGranted: input.permissionsGranted,
        importEnabled: input.importEnabled,
        exportEnabled: input.exportEnabled,
      },
      update: {
        platform: input.platform,
        permissionsGranted: input.permissionsGranted,
        importEnabled: input.importEnabled,
        exportEnabled: input.exportEnabled,
      },
    });
    return toHealthConnectionDto(connection);
  }

  async disconnect(userId: string, provider: Parameters<HealthRepositoryPort["disconnect"]>[1]) {
    const connection = await this.prisma.healthConnection.upsert({
      where: { userId_provider: { userId, provider } },
      create: {
        userId,
        provider,
        platform: provider === "APPLE_HEALTH" ? "ios" : provider === "ANDROID_HEALTH_CONNECT" ? "android" : "external",
        permissionsGranted: false,
        importEnabled: false,
        exportEnabled: false,
      },
      update: {
        permissionsGranted: false,
        importEnabled: false,
        exportEnabled: false,
      },
    });
    return toHealthConnectionDto(connection);
  }

  async updateSyncSettings(userId: string, provider: Parameters<HealthRepositoryPort["updateSyncSettings"]>[1], input: Parameters<HealthRepositoryPort["updateSyncSettings"]>[2]) {
    const connection = await this.prisma.healthConnection.update({
      where: { userId_provider: { userId, provider } },
      data: {
        ...(input.importEnabled !== undefined ? { importEnabled: input.importEnabled } : {}),
        ...(input.exportEnabled !== undefined ? { exportEnabled: input.exportEnabled } : {}),
      },
    });
    return toHealthConnectionDto(connection);
  }

  async markSynced(userId: string, provider: Parameters<HealthRepositoryPort["markSynced"]>[1]) {
    await this.prisma.healthConnection.update({
      where: { userId_provider: { userId, provider } },
      data: { lastSyncAt: new Date() },
    });
  }

  async createSyncLog(input: Parameters<HealthRepositoryPort["createSyncLog"]>[0]) {
    const log = await this.prisma.healthSyncLog.create({
      data: {
        userId: input.userId,
        provider: input.provider,
        direction: input.direction,
        status: input.status,
        ...(input.message ? { message: input.message.slice(0, 500) } : {}),
      },
    });
    return toHealthSyncLogDto(log);
  }

  async syncLogs(userId: string) {
    const logs = await this.prisma.healthSyncLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return logs.map(toHealthSyncLogDto);
  }

  async adminOverview() {
    const [appleHealthUsers, androidHealthConnectUsers, connectedUsers, importedWorkouts, exportedWorkouts, totalLogs, successfulLogs, syncErrors, sourceDevices] =
      await Promise.all([
        this.prisma.healthConnection.count({ where: { provider: "APPLE_HEALTH", permissionsGranted: true } }),
        this.prisma.healthConnection.count({ where: { provider: "ANDROID_HEALTH_CONNECT", permissionsGranted: true } }),
        this.prisma.healthConnection.count({ where: { permissionsGranted: true } }),
        this.prisma.run.count({ where: { importedFromHealthAt: { not: null } } }),
        this.prisma.run.count({ where: { syncedToHealthAt: { not: null } } }),
        this.prisma.healthSyncLog.count(),
        this.prisma.healthSyncLog.count({ where: { status: "SUCCESS" } }),
        this.prisma.healthSyncLog.count({ where: { status: "FAILED" } }),
        this.prisma.run.groupBy({
          by: ["sourceDevice"],
          where: { sourceDevice: { not: null } },
          _count: { _all: true },
          orderBy: { _count: { sourceDevice: "desc" } },
          take: 8,
        }),
      ]);

    return {
      appleHealthUsers,
      androidHealthConnectUsers,
      connectedUsers,
      importedWorkouts,
      exportedWorkouts,
      syncSuccessRate: totalLogs > 0 ? Math.round((successfulLogs / totalLogs) * 100) : 100,
      syncErrors,
      popularSourceDevices: sourceDevices.map((device) => ({ label: device.sourceDevice ?? "Unknown", value: device._count._all })),
    };
  }

  async adminProviders() {
    return providers;
  }

  async adminSyncErrors() {
    const logs = await this.prisma.healthSyncLog.findMany({
      where: { status: "FAILED" },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return logs.map(toHealthSyncLogDto);
  }
}
