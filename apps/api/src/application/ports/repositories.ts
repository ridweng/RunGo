import type {
  AdminOverviewDto,
  AdminUserDto,
  AuthUser,
  CityDto,
  ConquestDto,
  HealthAdminOverviewDto,
  HealthConnectionDto,
  HealthProviderDto,
  HealthProviderId,
  HealthStatusDto,
  HealthSyncLogDto,
  PaginatedResult,
  RunDto,
  TeamDto,
  TeamInviteDto,
  TeamLeaderboardDto,
  TerritoryDto,
  TrailDto,
  UsageMetricDto,
  UUID,
} from "@rungo/types";
import type { UserEntity } from "../../domain/entities/user.entity";
import type { TrailEntity } from "../../domain/entities/trail.entity";
import type { TerritoryEntity } from "../../domain/entities/territory.entity";
import type { RunEntity } from "../../domain/entities/run.entity";

export type CreateUserInput = {
  email: string;
  name: string;
  username: string;
  passwordHash: string;
  country: string;
  city: string;
  languagePreference?: "en" | "es" | null;
  teamId?: UUID | null;
  emailVerified?: boolean;
  emailVerificationTokenHash?: string | null;
  emailVerificationTokenExpiresAt?: Date | null;
  canUseDevGpsSimulator?: boolean;
};

export type UserSearchInput = {
  query?: string | undefined;
  city?: string | undefined;
  country?: string | undefined;
  role?: "USER" | "ADMIN" | undefined;
  page: number;
  pageSize: number;
};

export interface UserRepositoryPort {
  create(input: CreateUserInput): Promise<UserEntity>;
  findByEmail(email: string): Promise<UserEntity | null>;
  findByEmailVerificationTokenHash(tokenHash: string): Promise<UserEntity | null>;
  findById(id: UUID): Promise<UserEntity | null>;
  updateLastLogin(id: UUID): Promise<void>;
  setEmailVerificationToken(id: UUID, tokenHash: string, expiresAt: Date): Promise<void>;
  markEmailVerified(id: UUID): Promise<UserEntity>;
  attachPendingInvites(email: string, userId: UUID): Promise<void>;
  updateProfile(id: UUID, input: Partial<Pick<UserEntity, "username" | "city" | "country" | "teamId" | "languagePreference">>): Promise<AuthUser>;
  search(input: UserSearchInput): Promise<PaginatedResult<AdminUserDto>>;
}

export interface TeamRepositoryPort {
  list(): Promise<TeamDto[]>;
  findById(id: UUID): Promise<TeamDto | null>;
  findDefault(city: string, country: string): Promise<TeamDto | null>;
  leaderboard(): Promise<TeamLeaderboardDto[]>;
}

export interface TeamInviteRepositoryPort {
  create(input: { teamId: UUID; invitedByUserId: UUID; invitedEmail: string; invitedUserId?: UUID | null; expiresAt: Date; tokenHash?: string | null }): Promise<TeamInviteDto>;
  findActivePending(teamId: UUID, invitedEmail: string): Promise<TeamInviteDto | null>;
  listSent(userId: UUID): Promise<TeamInviteDto[]>;
  listReceived(email: string, userId: UUID): Promise<TeamInviteDto[]>;
  findPendingForUser(id: UUID, email: string, userId: UUID): Promise<TeamInviteDto | null>;
  accept(id: UUID, userId: UUID): Promise<TeamInviteDto>;
  decline(id: UUID, userId: UUID): Promise<TeamInviteDto>;
}

export interface CityRepositoryPort {
  list(): Promise<CityDto[]>;
  findById(id: UUID): Promise<CityDto | null>;
}

export interface TrailRepositoryPort {
  list(cityId?: UUID): Promise<TrailDto[]>;
  findById(id: UUID): Promise<TrailDto | null>;
  findEntitiesByCity(cityId: UUID): Promise<TrailEntity[]>;
}

export interface TerritoryRepositoryPort {
  list(cityId?: UUID): Promise<TerritoryDto[]>;
  findById(id: UUID): Promise<TerritoryDto | null>;
  findEntitiesByCity(cityId: UUID): Promise<TerritoryEntity[]>;
  setControlledByTeam(territoryId: UUID, teamId: UUID): Promise<void>;
}

export interface RunRepositoryPort {
  start(input: { userId: UUID; cityId: UUID; startedAt: Date }): Promise<RunDto>;
  findById(id: UUID): Promise<RunEntity | null>;
  finish(input: {
    id: UUID;
    endedAt: Date;
    distanceMeters: number;
    durationSeconds: number;
    averagePace: number;
    gpsTrace: RunDto["gpsTrace"];
    locationSource?: RunDto["locationSource"];
    isDevSimulated?: boolean;
  }): Promise<RunDto>;
  listForUser(userId: UUID): Promise<RunDto[]>;
  listAll(page: number, pageSize: number): Promise<PaginatedResult<RunDto>>;
  importHealthWorkout(input: {
    userId: UUID;
    cityId: UUID;
    startedAt: Date;
    endedAt: Date;
    distanceMeters: number;
    durationSeconds: number;
    averagePace: number;
    gpsTrace: RunDto["gpsTrace"];
    externalProvider: HealthProviderId;
    externalWorkoutId: string;
    importedFromHealthAt: Date;
    heartRateAvg?: number;
    heartRateMax?: number;
    caloriesBurned?: number;
    steps?: number;
    sourceDevice?: string;
  }): Promise<RunDto>;
  updateHealthMetadata(
    id: UUID,
    userId: UUID,
    input: Partial<{
      externalProvider: HealthProviderId;
      externalWorkoutId: string;
      externalSyncStatus: RunDto["externalSyncStatus"];
      syncedToHealthAt: Date;
      importedFromHealthAt: Date;
      heartRateAvg: number;
      heartRateMax: number;
      caloriesBurned: number;
      steps: number;
      sourceDevice: string;
    }>,
  ): Promise<RunDto>;
}

export interface ConquestRepositoryPort {
  createMany(input: {
    userId: UUID;
    teamId: UUID;
    runId: UUID;
    cityId: UUID;
    country: string;
    trailIds: UUID[];
    territoryIds: UUID[];
  }): Promise<ConquestDto[]>;
  listForUser(userId: UUID): Promise<ConquestDto[]>;
  listForTeam(teamId: UUID): Promise<ConquestDto[]>;
  listForTerritory(territoryId: UUID): Promise<ConquestDto[]>;
  listAll(page: number, pageSize: number): Promise<PaginatedResult<ConquestDto>>;
}

export interface MetricsRepositoryPort {
  overview(): Promise<AdminOverviewDto>;
  usageByCountry(): Promise<UsageMetricDto[]>;
  usageByCity(): Promise<UsageMetricDto[]>;
  record(input: {
    type:
      | "USER_REGISTERED"
      | "APP_OPEN"
      | "LOGIN"
      | "ADMIN_LOGIN"
      | "RUN_STARTED"
      | "RUN_COMPLETED"
      | "TERRITORY_CONQUERED"
      | "TRAIL_CONQUERED"
      | "PROFILE_UPDATED"
      | "HEALTH_CONNECTED"
      | "HEALTH_DISCONNECTED"
      | "HEALTH_SYNCED"
      | "CONQUEST_CREATED"
      | "ADMIN_ACCESS"
      | "LOGOUT";
    userId?: UUID | undefined;
    country?: string | undefined;
    city?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
  }): Promise<void>;
}

export interface RefreshTokenRepositoryPort {
  create(input: { id: UUID; userId: UUID; tokenHash: string; expiresAt: Date }): Promise<void>;
  findActiveByHash(tokenHash: string): Promise<{ id: UUID; userId: UUID; expiresAt: Date } | null>;
  revoke(id: UUID, replacedById?: UUID | undefined): Promise<void>;
  revokeAllForUser(userId: UUID): Promise<void>;
}

export interface HealthRepositoryPort {
  providers(): Promise<HealthProviderDto[]>;
  status(userId: UUID): Promise<HealthStatusDto>;
  connect(input: {
    userId: UUID;
    provider: HealthProviderId;
    platform: HealthConnectionDto["platform"];
    permissionsGranted: boolean;
    importEnabled: boolean;
    exportEnabled: boolean;
  }): Promise<HealthConnectionDto>;
  disconnect(userId: UUID, provider: HealthProviderId): Promise<HealthConnectionDto>;
  updateSyncSettings(userId: UUID, provider: HealthProviderId, input: { importEnabled?: boolean; exportEnabled?: boolean }): Promise<HealthConnectionDto>;
  markSynced(userId: UUID, provider: HealthProviderId): Promise<void>;
  createSyncLog(input: {
    userId: UUID;
    provider: HealthProviderId;
    direction: HealthSyncLogDto["direction"];
    status: HealthSyncLogDto["status"];
    message?: string;
  }): Promise<HealthSyncLogDto>;
  syncLogs(userId: UUID): Promise<HealthSyncLogDto[]>;
  adminOverview(): Promise<HealthAdminOverviewDto>;
  adminProviders(): Promise<HealthProviderDto[]>;
  adminSyncErrors(): Promise<HealthSyncLogDto[]>;
}
