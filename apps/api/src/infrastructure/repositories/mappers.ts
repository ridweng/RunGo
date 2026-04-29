import type { City, Conquest, HealthConnection, HealthSyncLog, Run, Team, TeamInvite, Territory, Trail, User } from "@prisma/client";
import type {
  AdminUserDto,
  CityDto,
  ConquestDto,
  GeoJsonLineString,
  GeoJsonPolygon,
  GpsPoint,
  HealthConnectionDto,
  HealthSyncLogDto,
  RunDto,
  TeamDto,
  TerritoryDto,
  TrailDto,
} from "@rungo/types";
import type { UserEntity } from "../../domain/entities/user.entity";
import type { TrailEntity } from "../../domain/entities/trail.entity";
import type { TerritoryEntity } from "../../domain/entities/territory.entity";
import type { RunEntity } from "../../domain/entities/run.entity";

export const toUserEntity = (user: User): UserEntity => ({
  id: user.id,
  email: user.email,
  name: user.name,
  username: user.username,
  passwordHash: user.passwordHash,
  role: user.role,
  country: user.country,
  city: user.city,
  languagePreference: (user.languagePreference as "en" | "es" | null) ?? null,
  teamId: user.teamId,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  lastLoginAt: user.lastLoginAt,
  isActive: user.isActive,
  canUseDevGpsSimulator: user.canUseDevGpsSimulator,
  emailVerified: user.emailVerified,
  emailVerifiedAt: user.emailVerifiedAt,
  emailVerificationTokenHash: user.emailVerificationTokenHash,
  emailVerificationTokenExpiresAt: user.emailVerificationTokenExpiresAt,
});

export const toAdminUserDto = (user: User): AdminUserDto => ({
  id: user.id,
  email: user.email,
  name: user.name,
  username: user.username,
  role: user.role,
  country: user.country,
  city: user.city,
  languagePreference: (user.languagePreference as "en" | "es" | null) ?? null,
  teamId: user.teamId,
  isActive: user.isActive,
  canUseDevGpsSimulator: user.canUseDevGpsSimulator,
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
  lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
});

export const toTeamDto = (team: Team): TeamDto => ({
  id: team.id,
  name: team.name,
  color: team.color,
  city: team.city,
  country: team.country,
});

export const toCityDto = (city: City): CityDto => ({
  id: city.id,
  name: city.name,
  country: city.country,
  latitude: city.latitude,
  longitude: city.longitude,
});

export const toTrailDto = (trail: Trail): TrailDto => ({
  id: trail.id,
  cityId: trail.cityId,
  name: trail.name,
  description: trail.description,
  difficulty: trail.difficulty,
  distanceMeters: trail.distanceMeters,
  estimatedDurationMinutes: trail.estimatedDurationMinutes,
  geoJsonPath: trail.geoJsonPath as unknown as GeoJsonLineString,
  source: trail.source,
  ownerTeamId: trail.ownerTeamId,
  controlStrength: trail.controlStrength,
  status: trail.status,
  completionThreshold: 0.7,
});

export const toTrailEntity = (trail: Trail): TrailEntity => ({
  ...toTrailDto(trail),
  createdAt: trail.createdAt,
});

export const toTerritoryDto = (territory: Territory): TerritoryDto => ({
  id: territory.id,
  cityId: territory.cityId,
  name: territory.name,
  geoJsonPolygon: territory.geoJsonPolygon as unknown as GeoJsonPolygon,
  controlledByTeamId: territory.controlledByTeamId,
  controlStrength: territory.controlStrength,
  status: territory.status,
  holdSeconds: territory.holdSeconds,
  protectionExpiresAt: territory.protectionExpiresAt?.toISOString() ?? null,
});

export const toTerritoryEntity = (territory: Territory): TerritoryEntity => ({
  ...toTerritoryDto(territory),
  createdAt: territory.createdAt,
  updatedAt: territory.updatedAt,
});

export const toRunDto = (run: Run): RunDto => ({
  id: run.id,
  userId: run.userId,
  cityId: run.cityId,
  startedAt: run.startedAt.toISOString(),
  endedAt: run.endedAt?.toISOString() ?? null,
  distanceMeters: run.distanceMeters,
  durationSeconds: run.durationSeconds,
  averagePace: run.averagePace,
  gpsTrace: run.gpsTrace as unknown as GpsPoint[],
  status: run.status,
  locationSource: run.locationSource,
  isDevSimulated: run.isDevSimulated,
  externalProvider: run.externalProvider,
  externalWorkoutId: run.externalWorkoutId,
  externalSyncStatus: run.externalSyncStatus,
  syncedToHealthAt: run.syncedToHealthAt?.toISOString() ?? null,
  importedFromHealthAt: run.importedFromHealthAt?.toISOString() ?? null,
  heartRateAvg: run.heartRateAvg,
  heartRateMax: run.heartRateMax,
  caloriesBurned: run.caloriesBurned,
  steps: run.steps,
  sourceDevice: run.sourceDevice,
});

export const toRunEntity = (run: Run): RunEntity => ({
  id: run.id,
  userId: run.userId,
  cityId: run.cityId,
  startedAt: run.startedAt,
  endedAt: run.endedAt,
  distanceMeters: run.distanceMeters,
  durationSeconds: run.durationSeconds,
  averagePace: run.averagePace,
  gpsTrace: run.gpsTrace as unknown as GpsPoint[],
  status: run.status,
  locationSource: run.locationSource,
  isDevSimulated: run.isDevSimulated,
  externalProvider: run.externalProvider,
  externalWorkoutId: run.externalWorkoutId,
  externalSyncStatus: run.externalSyncStatus,
  syncedToHealthAt: run.syncedToHealthAt,
  importedFromHealthAt: run.importedFromHealthAt,
  heartRateAvg: run.heartRateAvg,
  heartRateMax: run.heartRateMax,
  caloriesBurned: run.caloriesBurned,
  steps: run.steps,
  sourceDevice: run.sourceDevice,
  createdAt: run.createdAt,
});

export const toConquestDto = (conquest: Conquest): ConquestDto => ({
  id: conquest.id,
  userId: conquest.userId,
  teamId: conquest.teamId,
  trailId: conquest.trailId,
  territoryId: conquest.territoryId,
  runId: conquest.runId,
  cityId: conquest.cityId,
  country: conquest.country,
  conqueredAt: conquest.conqueredAt.toISOString(),
});

export const toHealthConnectionDto = (connection: HealthConnection): HealthConnectionDto => ({
  id: connection.id,
  userId: connection.userId,
  provider: connection.provider,
  platform: connection.platform,
  permissionsGranted: connection.permissionsGranted,
  importEnabled: connection.importEnabled,
  exportEnabled: connection.exportEnabled,
  lastSyncAt: connection.lastSyncAt?.toISOString() ?? null,
  createdAt: connection.createdAt.toISOString(),
  updatedAt: connection.updatedAt.toISOString(),
});

export const toHealthSyncLogDto = (log: HealthSyncLog): HealthSyncLogDto => ({
  id: log.id,
  userId: log.userId,
  provider: log.provider,
  direction: log.direction,
  status: log.status,
  message: log.message,
  createdAt: log.createdAt.toISOString(),
});

export const toTeamInviteDto = (
  invite: TeamInvite & {
    team: Team;
    invitedByUser: Pick<User, "id" | "name" | "username">;
  },
) => ({
  id: invite.id,
  teamId: invite.teamId,
  teamName: invite.team.name,
  teamColor: invite.team.color,
  invitedByUserId: invite.invitedByUserId,
  invitedByName: invite.invitedByUser.name || invite.invitedByUser.username,
  invitedEmail: invite.invitedEmail,
  invitedUserId: invite.invitedUserId,
  status: invite.status,
  expiresAt: invite.expiresAt.toISOString(),
  acceptedAt: invite.acceptedAt?.toISOString() ?? null,
  declinedAt: invite.declinedAt?.toISOString() ?? null,
  createdAt: invite.createdAt.toISOString(),
});
