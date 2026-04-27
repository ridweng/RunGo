import type { City, Conquest, Run, Team, Territory, Trail, User } from "@prisma/client";
import type { AdminUserDto, CityDto, ConquestDto, GeoJsonLineString, GeoJsonPolygon, GpsPoint, RunDto, TeamDto, TerritoryDto, TrailDto } from "@rungo/types";
import type { UserEntity } from "../../domain/entities/user.entity";
import type { TrailEntity } from "../../domain/entities/trail.entity";
import type { TerritoryEntity } from "../../domain/entities/territory.entity";
import type { RunEntity } from "../../domain/entities/run.entity";

export const toUserEntity = (user: User): UserEntity => ({
  id: user.id,
  email: user.email,
  username: user.username,
  passwordHash: user.passwordHash,
  role: user.role,
  country: user.country,
  city: user.city,
  teamId: user.teamId,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  lastLoginAt: user.lastLoginAt,
  isActive: user.isActive,
});

export const toAdminUserDto = (user: User): AdminUserDto => ({
  id: user.id,
  email: user.email,
  username: user.username,
  role: user.role,
  country: user.country,
  city: user.city,
  teamId: user.teamId,
  isActive: user.isActive,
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
