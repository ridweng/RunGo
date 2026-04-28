import { Body, Controller, ForbiddenException, Get, Inject, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { LoginDto } from "../../../application/dto/auth.dto";
import { PaginationDto, UserSearchDto } from "../../../application/dto/pagination.dto";
import { CACHE_PORT, CONQUEST_REPOSITORY, HEALTH_REPOSITORY, METRICS_REPOSITORY, RUN_REPOSITORY, TEAM_REPOSITORY, USER_REPOSITORY } from "../../../application/ports/tokens";
import type { CachePort } from "../../../application/ports/cache";
import type { ConquestRepositoryPort, HealthRepositoryPort, MetricsRepositoryPort, RunRepositoryPort, TeamRepositoryPort, UserRepositoryPort } from "../../../application/ports/repositories";
import { LoginUserUseCase } from "../../../application/use-cases/auth.use-cases";
import { TerritoryGameplayService } from "../../../application/services/territory-gameplay.service";
import { SchemaExplorerService } from "../../../infrastructure/database/schema-explorer.service";
import { PrismaService } from "../../../infrastructure/database/prisma/prisma.service";
import type { RequestWithUser } from "../../../common/request-user";
import { AdminGuard } from "../guards/admin.guard";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";

@Controller("admin")
export class AdminController {
  constructor(
    private readonly loginUser: LoginUserUseCase,
    private readonly schemaExplorer: SchemaExplorerService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(RUN_REPOSITORY) private readonly runs: RunRepositoryPort,
    @Inject(CONQUEST_REPOSITORY) private readonly conquests: ConquestRepositoryPort,
    @Inject(TEAM_REPOSITORY) private readonly teams: TeamRepositoryPort,
    @Inject(HEALTH_REPOSITORY) private readonly health: HealthRepositoryPort,
    @Inject(METRICS_REPOSITORY) private readonly metrics: MetricsRepositoryPort,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    private readonly prisma: PrismaService,
    private readonly territoryGameplay: TerritoryGameplayService,
  ) {}

  @Post("login")
  async login(@Body() body: LoginDto) {
    const result = await this.loginUser.execute(body);
    if (result.user.role !== "ADMIN") throw new ForbiddenException("Admin role required");
    return result;
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("stats/overview")
  async overview(@Req() request: RequestWithUser) {
    await this.recordAdminAccess(request.user);
    const cached = await this.cache.get("admin:stats:overview");
    if (cached) return cached;
    const overview = await this.metrics.overview();
    await this.cache.set("admin:stats:overview", overview, 30);
    return overview;
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("stats/usage-by-country")
  usageByCountry() {
    return this.metrics.usageByCountry();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("stats/usage-by-city")
  usageByCity() {
    return this.metrics.usageByCity();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("users/search")
  searchUsers(@Query() query: UserSearchDto) {
    return this.users.search({
      query: query.query,
      city: query.city,
      country: query.country,
      role: query.role,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("database/schemas")
  async schemas(@Req() request: RequestWithUser) {
    await this.recordAdminAccess(request.user);
    return this.schemaExplorer.schemas();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("database/tables")
  async tables(@Req() request: RequestWithUser) {
    await this.recordAdminAccess(request.user);
    return this.schemaExplorer.tables();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("database/tables/:tableName/columns")
  async tableColumns(@Req() request: RequestWithUser, @Param("tableName") tableName: string) {
    await this.recordAdminAccess(request.user);
    return this.schemaExplorer.tableColumns(tableName);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("database/tables/:tableName")
  async table(@Req() request: RequestWithUser, @Param("tableName") tableName: string, @Query() query: PaginationDto) {
    await this.recordAdminAccess(request.user);
    return this.schemaExplorer.tableRows(tableName, query.page, query.pageSize);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("activations")
  activations() {
    return this.metrics.overview();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("runs")
  listRuns(@Query() query: PaginationDto) {
    return this.runs.listAll(query.page, query.pageSize);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("conquests")
  listConquests(@Query() query: PaginationDto) {
    return this.conquests.listAll(query.page, query.pageSize);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("territory/metrics")
  async territoryMetrics() {
    const cached = await this.cache.get("admin:territory:metrics");
    if (cached) return cached;
    const metrics = await this.territoryGameplay.adminMetrics();
    await this.cache.set("admin:territory:metrics", metrics, 30);
    return metrics;
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("teams")
  teamsList() {
    return this.teams.list();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("health/overview")
  healthOverview() {
    return this.health.adminOverview();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("health/providers")
  healthProviders() {
    return this.health.adminProviders();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("health/sync-errors")
  healthSyncErrors() {
    return this.health.adminSyncErrors();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("stats/health-usage")
  healthUsage() {
    return this.health.adminOverview();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get("system/status")
  async systemStatus(@Req() request: RequestWithUser) {
    await this.recordAdminAccess(request.user);
    const [db, redis] = await Promise.allSettled([this.prisma.$queryRaw`SELECT 1`, this.cache.get("system:status:probe")]);
    return {
      api: "ok",
      database: db.status === "fulfilled" ? "ok" : "degraded",
      redis: redis.status === "fulfilled" ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
    };
  }

  private async recordAdminAccess(user: RequestWithUser["user"]) {
    await this.metrics.record({
      type: "ADMIN_ACCESS",
      userId: user.id,
      country: user.country,
      city: user.city,
    });
  }
}
