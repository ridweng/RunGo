import { Controller, Get, Inject } from "@nestjs/common";
import { CACHE_PORT } from "../../../application/ports/tokens";
import type { CachePort } from "../../../application/ports/cache";
import { PrismaService } from "../../../infrastructure/database/prisma/prisma.service";

@Controller("system/health")
export class SystemHealthController {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  @Get()
  async health() {
    return { status: "ok", service: "rungo-api", timestamp: new Date().toISOString() };
  }

  @Get("readiness")
  async readiness() {
    const checks: Record<string, "ok" | "degraded"> = {
      database: "ok",
      redis: "ok",
    };

    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      checks.database = "degraded";
    }

    try {
      const key = "system:readiness:ping";
      await this.cache.set(key, "ok", 10);
      await this.cache.get(key);
      await this.cache.del(key);
    } catch {
      checks.redis = "degraded";
    }

    const status = checks.database === "ok" && checks.redis === "ok" ? "ok" : "degraded";
    return {
      status,
      service: "rungo-api",
      checks,
      timestamp: new Date().toISOString(),
    };
  }
}
