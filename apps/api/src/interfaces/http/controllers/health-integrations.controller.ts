import { Body, Controller, Get, Inject, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { HEALTH_REPOSITORY, METRICS_REPOSITORY } from "../../../application/ports/tokens";
import type { HealthRepositoryPort, MetricsRepositoryPort } from "../../../application/ports/repositories";
import { ConnectHealthDto, DisconnectHealthDto, SyncHealthDto } from "../../../application/dto/health/health.dto";
import type { RequestWithUser } from "../../../common/request-user";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";

@UseGuards(JwtAuthGuard)
@Controller("health")
export class HealthIntegrationsController {
  constructor(
    @Inject(HEALTH_REPOSITORY) private readonly health: HealthRepositoryPort,
    @Inject(METRICS_REPOSITORY) private readonly metrics: MetricsRepositoryPort,
  ) {}

  @Get("providers")
  providers() {
    return this.health.providers();
  }

  @Get("status")
  status(@Req() request: RequestWithUser) {
    return this.health.status(request.user.id);
  }

  @Post("connect")
  async connect(@Req() request: RequestWithUser, @Body() body: ConnectHealthDto) {
    const connection = await this.health.connect({
      userId: request.user.id,
      provider: body.provider,
      platform: body.platform,
      permissionsGranted: body.permissionsGranted,
      importEnabled: body.importEnabled,
      exportEnabled: body.exportEnabled,
    });
    await this.metrics.record({
      type: "HEALTH_CONNECTED",
      userId: request.user.id,
      country: request.user.country,
      city: request.user.city,
      metadata: { provider: body.provider, platform: body.platform },
    });
    return connection;
  }

  @Post("disconnect")
  async disconnect(@Req() request: RequestWithUser, @Body() body: DisconnectHealthDto) {
    const connection = await this.health.disconnect(request.user.id, body.provider);
    await this.metrics.record({
      type: "HEALTH_DISCONNECTED",
      userId: request.user.id,
      country: request.user.country,
      city: request.user.city,
      metadata: { provider: body.provider },
    });
    return connection;
  }

  @Patch("sync-settings")
  syncSettings(@Req() request: RequestWithUser, @Body() body: SyncHealthDto) {
    const settings: { importEnabled?: boolean; exportEnabled?: boolean } = {};
    if (body.importEnabled !== undefined) settings.importEnabled = body.importEnabled;
    if (body.exportEnabled !== undefined) settings.exportEnabled = body.exportEnabled;
    return this.health.updateSyncSettings(request.user.id, body.provider, settings);
  }

  @Post("sync")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async sync(@Req() request: RequestWithUser, @Body() body: SyncHealthDto) {
    if (body.importEnabled !== undefined || body.exportEnabled !== undefined) {
      const settings: { importEnabled?: boolean; exportEnabled?: boolean } = {};
      if (body.importEnabled !== undefined) settings.importEnabled = body.importEnabled;
      if (body.exportEnabled !== undefined) settings.exportEnabled = body.exportEnabled;
      await this.health.updateSyncSettings(request.user.id, body.provider, settings);
    }
    await this.health.markSynced(request.user.id, body.provider);
    const log = await this.health.createSyncLog({
      userId: request.user.id,
      provider: body.provider,
      direction: "IMPORT",
      status: "SUCCESS",
      message: "Manual sync completed by mobile client",
    });
    await this.metrics.record({
      type: "HEALTH_SYNCED",
      userId: request.user.id,
      country: request.user.country,
      city: request.user.city,
      metadata: { provider: body.provider },
    });
    return { status: "SUCCESS", log };
  }

  @Get("sync/logs")
  logs(@Req() request: RequestWithUser) {
    return this.health.syncLogs(request.user.id);
  }
}
