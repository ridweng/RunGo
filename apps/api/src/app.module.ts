import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { ThrottlerModule } from "@nestjs/throttler";
import { HttpExceptionFilter } from "./common/http-exception.filter";
import { validateApiEnv } from "./config/validation";
import {
  CACHE_PORT,
  CITY_REPOSITORY,
  CONQUEST_REPOSITORY,
  EXTERNAL_TRAIL_SOURCE,
  HEALTH_REPOSITORY,
  METRICS_REPOSITORY,
  PASSWORD_HASHER,
  REFRESH_TOKEN_REPOSITORY,
  RUN_REPOSITORY,
  TEAM_REPOSITORY,
  TERRITORY_REPOSITORY,
  TOKEN_SERVICE,
  TRAIL_REPOSITORY,
  USER_REPOSITORY,
} from "./application/ports/tokens";
import { LoginUserUseCase, LogoutUseCase, RefreshSessionUseCase, RegisterUserUseCase } from "./application/use-cases/auth.use-cases";
import { FinishRunUseCase, StartRunUseCase } from "./application/use-cases/run.use-cases";
import { PrismaService } from "./infrastructure/database/prisma/prisma.service";
import { SchemaExplorerService } from "./infrastructure/database/schema-explorer.service";
import { Argon2PasswordHasher } from "./infrastructure/auth/argon2-password-hasher";
import { JwtStrategy } from "./infrastructure/auth/jwt.strategy";
import { JwtTokenAdapter } from "./infrastructure/auth/jwt-token.adapter";
import { RedisCacheAdapter } from "./infrastructure/redis/redis-cache.adapter";
import { TrailImportService } from "./infrastructure/external/trail-import.service";
import { PrismaCityRepository, PrismaTerritoryRepository, PrismaTrailRepository } from "./infrastructure/repositories/prisma-catalog.repositories";
import { PrismaConquestRepository } from "./infrastructure/repositories/prisma-conquest.repository";
import { PrismaMetricsRepository } from "./infrastructure/repositories/prisma-metrics.repository";
import { PrismaRefreshTokenRepository } from "./infrastructure/repositories/prisma-refresh-token.repository";
import { PrismaRunRepository } from "./infrastructure/repositories/prisma-run.repository";
import { PrismaTeamRepository } from "./infrastructure/repositories/prisma-team.repository";
import { PrismaUserRepository } from "./infrastructure/repositories/prisma-user.repository";
import { PrismaHealthRepository } from "./infrastructure/repositories/health/prisma-health.repository";
import { AdminController } from "./interfaces/http/controllers/admin.controller";
import { AuthController } from "./interfaces/http/controllers/auth.controller";
import { CitiesController, TeamsController, TerritoriesController, TrailsController } from "./interfaces/http/controllers/catalog.controller";
import { ConquestsController } from "./interfaces/http/controllers/conquests.controller";
import { SystemHealthController } from "./interfaces/http/controllers/health.controller";
import { HealthIntegrationsController } from "./interfaces/http/controllers/health-integrations.controller";
import { RunsController } from "./interfaces/http/controllers/runs.controller";
import { UsersController } from "./interfaces/http/controllers/users.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateApiEnv }),
    PassportModule.register({ defaultStrategy: "jwt" }),
    JwtModule.register({}),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
  ],
  controllers: [
    AdminController,
    AuthController,
    CitiesController,
    ConquestsController,
    HealthIntegrationsController,
    SystemHealthController,
    RunsController,
    TeamsController,
    TerritoriesController,
    TrailsController,
    UsersController,
  ],
  providers: [
    PrismaService,
    SchemaExplorerService,
    Argon2PasswordHasher,
    JwtStrategy,
    JwtTokenAdapter,
    RedisCacheAdapter,
    TrailImportService,
    PrismaUserRepository,
    PrismaTeamRepository,
    PrismaCityRepository,
    PrismaTrailRepository,
    PrismaTerritoryRepository,
    PrismaRunRepository,
    PrismaConquestRepository,
    PrismaMetricsRepository,
    PrismaHealthRepository,
    PrismaRefreshTokenRepository,
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: USER_REPOSITORY, useExisting: PrismaUserRepository },
    { provide: TEAM_REPOSITORY, useExisting: PrismaTeamRepository },
    { provide: CITY_REPOSITORY, useExisting: PrismaCityRepository },
    { provide: TRAIL_REPOSITORY, useExisting: PrismaTrailRepository },
    { provide: TERRITORY_REPOSITORY, useExisting: PrismaTerritoryRepository },
    { provide: RUN_REPOSITORY, useExisting: PrismaRunRepository },
    { provide: CONQUEST_REPOSITORY, useExisting: PrismaConquestRepository },
    { provide: METRICS_REPOSITORY, useExisting: PrismaMetricsRepository },
    { provide: HEALTH_REPOSITORY, useExisting: PrismaHealthRepository },
    { provide: REFRESH_TOKEN_REPOSITORY, useExisting: PrismaRefreshTokenRepository },
    { provide: PASSWORD_HASHER, useExisting: Argon2PasswordHasher },
    { provide: TOKEN_SERVICE, useExisting: JwtTokenAdapter },
    { provide: CACHE_PORT, useExisting: RedisCacheAdapter },
    { provide: EXTERNAL_TRAIL_SOURCE, useExisting: TrailImportService },
    {
      provide: RegisterUserUseCase,
      useFactory: (users, teams, hasher, tokens, refreshTokens, metrics) =>
        new RegisterUserUseCase(users, teams, hasher, tokens, refreshTokens, metrics),
      inject: [USER_REPOSITORY, TEAM_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, REFRESH_TOKEN_REPOSITORY, METRICS_REPOSITORY],
    },
    {
      provide: LoginUserUseCase,
      useFactory: (users, hasher, tokens, refreshTokens, metrics) => new LoginUserUseCase(users, hasher, tokens, refreshTokens, metrics),
      inject: [USER_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, REFRESH_TOKEN_REPOSITORY, METRICS_REPOSITORY],
    },
    {
      provide: RefreshSessionUseCase,
      useFactory: (users, hasher, tokens, refreshTokens) => new RefreshSessionUseCase(users, hasher, tokens, refreshTokens),
      inject: [USER_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, REFRESH_TOKEN_REPOSITORY],
    },
    {
      provide: LogoutUseCase,
      useFactory: (hasher, tokens, refreshTokens, metrics) => new LogoutUseCase(hasher, tokens, refreshTokens, metrics),
      inject: [PASSWORD_HASHER, TOKEN_SERVICE, REFRESH_TOKEN_REPOSITORY, METRICS_REPOSITORY],
    },
    {
      provide: StartRunUseCase,
      useFactory: (cities, runs, metrics) => new StartRunUseCase(cities, runs, metrics),
      inject: [CITY_REPOSITORY, RUN_REPOSITORY, METRICS_REPOSITORY],
    },
    {
      provide: FinishRunUseCase,
      useFactory: (users, cities, trails, territories, runs, conquests, metrics) =>
        new FinishRunUseCase(users, cities, trails, territories, runs, conquests, metrics),
      inject: [USER_REPOSITORY, CITY_REPOSITORY, TRAIL_REPOSITORY, TERRITORY_REPOSITORY, RUN_REPOSITORY, CONQUEST_REPOSITORY, METRICS_REPOSITORY],
    },
  ],
})
export class AppModule {}
