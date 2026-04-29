import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { ThrottlerModule } from "@nestjs/throttler";
import { HttpExceptionFilter } from "./common/http-exception.filter";
import { RequestLoggingInterceptor } from "./common/request-logging.interceptor";
import { requestIdMiddleware } from "./common/request-id.middleware";
import { validateApiEnv } from "./config/validation";
import {
  CACHE_PORT,
  CITY_REPOSITORY,
  CONQUEST_REPOSITORY,
  EXTERNAL_TRAIL_SOURCE,
  HEALTH_REPOSITORY,
  MAIL_PORT,
  METRICS_REPOSITORY,
  PASSWORD_HASHER,
  REFRESH_TOKEN_REPOSITORY,
  RUN_REPOSITORY,
  TEAM_REPOSITORY,
  TEAM_INVITE_REPOSITORY,
  TERRITORY_REPOSITORY,
  TOKEN_SERVICE,
  TRAIL_REPOSITORY,
  USER_REPOSITORY,
} from "./application/ports/tokens";
import { EmailVerificationStatusUseCase, LoginUserUseCase, LogoutUseCase, RefreshSessionUseCase, RegisterUserUseCase, ResendVerificationEmailUseCase, VerifyEmailUseCase } from "./application/use-cases/auth.use-cases";
import { FinishRunUseCase, StartRunUseCase } from "./application/use-cases/run.use-cases";
import { TerritoryGameplayService } from "./application/services/territory-gameplay.service";
import { ListTeamInvitesUseCase, RespondTeamInviteUseCase, SendTeamInviteUseCase } from "./application/use-cases/team-invite.use-cases";
import { PrismaService } from "./infrastructure/database/prisma/prisma.service";
import { SchemaExplorerService } from "./infrastructure/database/schema-explorer.service";
import { Argon2PasswordHasher } from "./infrastructure/auth/argon2-password-hasher";
import { JwtStrategy } from "./infrastructure/auth/jwt.strategy";
import { JwtTokenAdapter } from "./infrastructure/auth/jwt-token.adapter";
import { RedisCacheAdapter } from "./infrastructure/redis/redis-cache.adapter";
import { NodemailerMailAdapter } from "./infrastructure/mail/nodemailer-mail.adapter";
import { TrailImportService } from "./infrastructure/external/trail-import.service";
import { PrismaCityRepository, PrismaTerritoryRepository, PrismaTrailRepository } from "./infrastructure/repositories/prisma-catalog.repositories";
import { PrismaConquestRepository } from "./infrastructure/repositories/prisma-conquest.repository";
import { PrismaMetricsRepository } from "./infrastructure/repositories/prisma-metrics.repository";
import { PrismaRefreshTokenRepository } from "./infrastructure/repositories/prisma-refresh-token.repository";
import { PrismaRunRepository } from "./infrastructure/repositories/prisma-run.repository";
import { PrismaTeamInviteRepository, PrismaTeamRepository } from "./infrastructure/repositories/prisma-team.repository";
import { PrismaUserRepository } from "./infrastructure/repositories/prisma-user.repository";
import { PrismaHealthRepository } from "./infrastructure/repositories/health/prisma-health.repository";
import { AdminController } from "./interfaces/http/controllers/admin.controller";
import { AuthController } from "./interfaces/http/controllers/auth.controller";
import { CitiesController, TeamsController, TerritoriesController, TrailsController } from "./interfaces/http/controllers/catalog.controller";
import { ConquestsController } from "./interfaces/http/controllers/conquests.controller";
import { TeamInvitesController } from "./interfaces/http/controllers/team-invites.controller";
import { SystemHealthController } from "./interfaces/http/controllers/health.controller";
import { HealthIntegrationsController } from "./interfaces/http/controllers/health-integrations.controller";
import { RunsController } from "./interfaces/http/controllers/runs.controller";
import { TerritoryGameplayController } from "./interfaces/http/controllers/territory-gameplay.controller";
import { UsersController } from "./interfaces/http/controllers/users.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateApiEnv }),
    PassportModule.register({ defaultStrategy: "jwt" }),
    JwtModule.register({}),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.getOrThrow<number>("RATE_LIMIT_TTL") * 1000,
          limit: config.getOrThrow<number>("RATE_LIMIT_MAX"),
        },
      ],
    }),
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
    TeamInvitesController,
    TerritoryGameplayController,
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
    NodemailerMailAdapter,
    TrailImportService,
    TerritoryGameplayService,
    PrismaUserRepository,
    PrismaTeamRepository,
    PrismaTeamInviteRepository,
    PrismaCityRepository,
    PrismaTrailRepository,
    PrismaTerritoryRepository,
    PrismaRunRepository,
    PrismaConquestRepository,
    PrismaMetricsRepository,
    PrismaHealthRepository,
    PrismaRefreshTokenRepository,
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: RequestLoggingInterceptor },
    { provide: USER_REPOSITORY, useExisting: PrismaUserRepository },
    { provide: TEAM_REPOSITORY, useExisting: PrismaTeamRepository },
    { provide: TEAM_INVITE_REPOSITORY, useExisting: PrismaTeamInviteRepository },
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
    { provide: MAIL_PORT, useExisting: NodemailerMailAdapter },
    { provide: EXTERNAL_TRAIL_SOURCE, useExisting: TrailImportService },
    {
      provide: RegisterUserUseCase,
      useFactory: (users, teams, hasher, mail, metrics, config: ConfigService) =>
        new RegisterUserUseCase(
          users,
          teams,
          hasher,
          mail,
          metrics,
          config.getOrThrow<string>("APP_PUBLIC_URL"),
          config.getOrThrow<number>("EMAIL_VERIFICATION_TOKEN_TTL_MINUTES"),
          config.get<string>("DEV_GPS_SIMULATOR_EMAIL") ?? "",
        ),
      inject: [USER_REPOSITORY, TEAM_REPOSITORY, PASSWORD_HASHER, MAIL_PORT, METRICS_REPOSITORY, ConfigService],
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
      provide: VerifyEmailUseCase,
      useFactory: (users, hasher) => new VerifyEmailUseCase(users, hasher),
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
    },
    {
      provide: ResendVerificationEmailUseCase,
      useFactory: (users, hasher, mail, config: ConfigService) =>
        new ResendVerificationEmailUseCase(
          users,
          hasher,
          mail,
          config.getOrThrow<string>("APP_PUBLIC_URL"),
          config.getOrThrow<number>("EMAIL_VERIFICATION_TOKEN_TTL_MINUTES"),
        ),
      inject: [USER_REPOSITORY, PASSWORD_HASHER, MAIL_PORT, ConfigService],
    },
    {
      provide: EmailVerificationStatusUseCase,
      useFactory: (users) => new EmailVerificationStatusUseCase(users),
      inject: [USER_REPOSITORY],
    },
    {
      provide: LogoutUseCase,
      useFactory: (hasher, tokens, refreshTokens, metrics) => new LogoutUseCase(hasher, tokens, refreshTokens, metrics),
      inject: [PASSWORD_HASHER, TOKEN_SERVICE, REFRESH_TOKEN_REPOSITORY, METRICS_REPOSITORY],
    },
    {
      provide: SendTeamInviteUseCase,
      useFactory: (users, teams, invites, mail, hasher, config: ConfigService) =>
        new SendTeamInviteUseCase(users, teams, invites, mail, hasher, config.getOrThrow<string>("APP_PUBLIC_URL")),
      inject: [USER_REPOSITORY, TEAM_REPOSITORY, TEAM_INVITE_REPOSITORY, MAIL_PORT, PASSWORD_HASHER, ConfigService],
    },
    {
      provide: ListTeamInvitesUseCase,
      useFactory: (users, invites) => new ListTeamInvitesUseCase(users, invites),
      inject: [USER_REPOSITORY, TEAM_INVITE_REPOSITORY],
    },
    {
      provide: RespondTeamInviteUseCase,
      useFactory: (users, invites, mail) => new RespondTeamInviteUseCase(users, invites, mail),
      inject: [USER_REPOSITORY, TEAM_INVITE_REPOSITORY, MAIL_PORT],
    },
    {
      provide: StartRunUseCase,
      useFactory: (cities, runs, metrics) => new StartRunUseCase(cities, runs, metrics),
      inject: [CITY_REPOSITORY, RUN_REPOSITORY, METRICS_REPOSITORY],
    },
    {
      provide: FinishRunUseCase,
      useFactory: (users, cities, trails, territories, runs, conquests, metrics, territoryGameplay, config: ConfigService) =>
        new FinishRunUseCase(users, cities, trails, territories, runs, conquests, metrics, territoryGameplay, config.get<boolean>("ENABLE_DEV_GPS_SIMULATOR") ?? false),
      inject: [USER_REPOSITORY, CITY_REPOSITORY, TRAIL_REPOSITORY, TERRITORY_REPOSITORY, RUN_REPOSITORY, CONQUEST_REPOSITORY, METRICS_REPOSITORY, TerritoryGameplayService, ConfigService],
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(requestIdMiddleware).forRoutes("*");
  }
}
