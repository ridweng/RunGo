import { Inject, Injectable } from "@nestjs/common";
import {
  calculateTraceDistanceMeters,
  gridCenterForKey,
  gridKeyForPoint,
  haversineDistanceMeters,
  hexLikePolygon,
  lineStringToCoordinates,
  nearestPointDistanceMeters,
  polygonToCoordinates,
  secondsInsidePolygon,
  traceCoverageRatio,
} from "@rungo/shared";
import type {
  AdminTerritoryMetricsDto,
  CaptureRuleConfigDto,
  CityLeaderboardEntryDto,
  ConquestSummaryDto,
  GpsPoint,
  MapStateDto,
  TerritoryCellDto,
  TerritoryEventDto,
  TerritoryGameplayStatus,
  TerritorySummaryDto,
  UUID,
} from "@rungo/types";
import { CACHE_PORT } from "../ports/tokens";
import type { CachePort } from "../ports/cache";
import { PrismaService } from "../../infrastructure/database/prisma/prisma.service";

const DEFAULT_RULES: CaptureRuleConfigDto = {
  hexClaimRadiusMeters: 100,
  zoneHoldSeconds: 30,
  trailCompletionThreshold: 0.7,
  stealThreshold: 60,
  decayHours: 24,
  cooldownMinutes: 15,
  vulnerabilityHours: 72,
};

const SCORE = {
  CLAIM_CELL: 10,
  REINFORCE_CELL: 3,
  STEAL_CELL: 25,
  COMPLETE_TRAIL: 50,
  CAPTURE_ZONE: 40,
  EXPLORE_CELL: 5,
};

const GPS_RULES = {
  minimumPoints: 3,
  maxAccuracyMeters: 75,
  maxJumpMeters: 500,
  maxSpeedMetersPerSecond: 12,
  maxAverageSpeedMetersPerSecond: 8,
  minimumDurationSeconds: 20,
  maxDistanceMeters: 100_000,
  mapStateTtlSeconds: 30,
  leaderboardTtlSeconds: 60,
  adminTtlSeconds: 30,
};

type OwnershipTarget = {
  id: string;
  kind: "CELL" | "TRAIL" | "ZONE";
  ownerTeamId: string | null;
  controlStrength: number;
  protectionExpiresAt: Date | null;
  lastReinforcedAt: Date | null;
};

@Injectable()
export class TerritoryGameplayService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  async rules(cityId?: string | null): Promise<CaptureRuleConfigDto> {
    const config = cityId
      ? await this.prisma.captureRuleConfig.findFirst({ where: { OR: [{ cityId }, { cityId: null }] }, orderBy: [{ cityId: "desc" }] })
      : await this.prisma.captureRuleConfig.findFirst({ where: { cityId: null } });
    if (!config) return DEFAULT_RULES;
    return {
      hexClaimRadiusMeters: config.hexClaimRadiusMeters,
      zoneHoldSeconds: config.zoneHoldSeconds,
      trailCompletionThreshold: config.trailCompletionThreshold,
      stealThreshold: config.stealThreshold,
      decayHours: config.decayHours,
      cooldownMinutes: config.cooldownMinutes,
      vulnerabilityHours: config.vulnerabilityHours,
    };
  }

  validateTrace(trace: GpsPoint[]) {
    const reasons: string[] = [];
    if (trace.length < GPS_RULES.minimumPoints) reasons.push("TOO_FEW_POINTS");
    const totalDistance = calculateTraceDistanceMeters(trace);
    let previousTime = 0;
    for (let index = 0; index < trace.length; index += 1) {
      const point = trace[index]!;
      const timestamp = new Date(point.timestamp).getTime();
      if (!Number.isFinite(timestamp) || timestamp <= previousTime) reasons.push("INVALID_TIMESTAMP_PROGRESSION");
      previousTime = timestamp;
      if (point.accuracyMeters != null && point.accuracyMeters > GPS_RULES.maxAccuracyMeters) reasons.push("LOW_GPS_ACCURACY");
      const previous = trace[index - 1];
      if (!previous) continue;
      const seconds = (timestamp - new Date(previous.timestamp).getTime()) / 1000;
      const distance = haversineDistanceMeters(previous, point);
      if (distance > GPS_RULES.maxJumpMeters) reasons.push("HUGE_GPS_JUMP");
      if (seconds > 0 && distance / seconds > GPS_RULES.maxSpeedMetersPerSecond) reasons.push("IMPOSSIBLE_SPEED_SPIKE");
    }
    const durationSeconds = this.durationSeconds(trace);
    if ((durationSeconds >= GPS_RULES.minimumDurationSeconds && totalDistance / Math.max(durationSeconds, 1) > GPS_RULES.maxAverageSpeedMetersPerSecond) || totalDistance > GPS_RULES.maxDistanceMeters) {
      reasons.push("UNREALISTIC_RUN_METRICS");
    }
    return [...new Set(reasons)];
  }

  async recordSuspicious(input: { userId: string; runId?: string; reasons: string[]; metadata?: Record<string, unknown> }) {
    if (input.reasons.length === 0) return;
    await this.prisma.suspiciousActivity.create({
      data: {
        userId: input.userId,
        ...(input.runId ? { runId: input.runId } : {}),
        reason: [...new Set(input.reasons)].join(","),
        severity: input.reasons.some((reason) => reason === "IMPOSSIBLE_SPEED_SPIKE" || reason === "HUGE_GPS_JUMP" || reason === "DUPLICATE_REPLAYED_TRACE") ? "HIGH" : "MEDIUM",
        metadataJson: (input.metadata ?? {}) as never,
      },
    });
  }

  async finishRun(input: { userId: UUID; teamId: UUID; cityId: UUID; runId: UUID; trace: GpsPoint[] }): Promise<ConquestSummaryDto> {
    const suspiciousReasons = this.validateTrace(input.trace);
    const replay = await this.prisma.run.findFirst({
      where: {
        userId: input.userId,
        id: { not: input.runId },
        status: "COMPLETED",
        gpsTrace: { equals: input.trace as never },
      },
      select: { id: true },
    });
    if (replay) suspiciousReasons.push("DUPLICATE_REPLAYED_TRACE");
    const rules = await this.rules(input.cityId);
    const now = new Date();
    const events: TerritoryEventDto[] = [];

    if (suspiciousReasons.length > 0) {
      await this.recordSuspicious({ userId: input.userId, runId: input.runId, reasons: suspiciousReasons, metadata: { points: input.trace.length, replayedRunId: replay?.id } });
    }

    const cellKeys = [...new Set(input.trace.map((point) => gridKeyForPoint(point)))];
    for (const gridKey of cellKeys) {
      const center = gridCenterForKey(gridKey, input.trace[0]?.latitude ?? 0);
      const cell = await this.prisma.territoryCell.upsert({
        where: { cityId_gridKey: { cityId: input.cityId, gridKey } },
        create: {
          cityId: input.cityId,
          gridKey,
          centerLat: center.latitude,
          centerLng: center.longitude,
          polygonGeoJson: hexLikePolygon(center),
        },
        update: {},
      });
      const event = await this.applyOwnership({
        target: {
          id: cell.id,
          kind: "CELL",
          ownerTeamId: cell.ownerTeamId,
          controlStrength: cell.controlStrength,
          protectionExpiresAt: cell.protectionExpiresAt,
          lastReinforcedAt: cell.lastReinforcedAt,
        },
        userId: input.userId,
        teamId: input.teamId,
        runId: input.runId,
        rules,
        now,
      });
      if (event) events.push(event);
    }

    const trails = await this.prisma.trail.findMany({ where: { cityId: input.cityId } });
    const distanceMeters = calculateTraceDistanceMeters(input.trace);
    for (const trail of trails) {
      const coverage = traceCoverageRatio(input.trace, lineStringToCoordinates(trail.geoJsonPath as never), rules.hexClaimRadiusMeters);
      if (coverage < rules.trailCompletionThreshold || distanceMeters < trail.distanceMeters * 0.45) continue;
      const event = await this.applyOwnership({
        target: {
          id: trail.id,
          kind: "TRAIL",
          ownerTeamId: trail.ownerTeamId,
          controlStrength: trail.controlStrength,
          protectionExpiresAt: trail.protectionExpiresAt,
          lastReinforcedAt: trail.lastReinforcedAt,
        },
        userId: input.userId,
        teamId: input.teamId,
        runId: input.runId,
        rules,
        now,
      });
      if (event) events.push(event);
    }

    const zones = await this.prisma.territory.findMany({ where: { cityId: input.cityId } });
    for (const zone of zones) {
      const heldSeconds = secondsInsidePolygon(input.trace, polygonToCoordinates(zone.geoJsonPolygon as never));
      if (heldSeconds < (zone.holdSeconds || rules.zoneHoldSeconds)) continue;
      const event = await this.applyOwnership({
        target: {
          id: zone.id,
          kind: "ZONE",
          ownerTeamId: zone.controlledByTeamId,
          controlStrength: zone.controlStrength,
          protectionExpiresAt: zone.protectionExpiresAt,
          lastReinforcedAt: zone.lastReinforcedAt,
        },
        userId: input.userId,
        teamId: input.teamId,
        runId: input.runId,
        rules,
        now,
      });
      if (event) events.push(event);
    }

    if (events.length > 0) await this.invalidate(input.cityId);

    const pointsAwarded = events.reduce((sum, event) => sum + event.pointsAwarded, 0);
    return {
      runId: input.runId,
      distanceMeters: Math.round(distanceMeters),
      durationSeconds: this.durationSeconds(input.trace),
      averagePace: 0,
      conquered: events.filter((event) => event.type === "CLAIM"),
      reinforced: events.filter((event) => event.type === "REINFORCE"),
      stolen: events.filter((event) => event.type === "STEAL"),
      contested: events.filter((event) => event.type === "CONTEST"),
      suspicious: suspiciousReasons.length > 0,
      pointsAwarded,
    };
  }

  async mapState(input: { cityId?: string; lat?: number; lng?: number; radius?: number; userTeamId?: string | null }): Promise<MapStateDto> {
    const radius = input.radius ?? 1200;
    const cacheVersion = await this.cacheVersion(input.cityId ?? null);
    const cacheKey = `map:state:${input.cityId ?? "all"}:${input.lat?.toFixed(3) ?? "x"}:${input.lng?.toFixed(3) ?? "x"}:${radius}:${input.userTeamId ?? "none"}:${cacheVersion}`;
    const cached = await this.cache.get<MapStateDto>(cacheKey);
    if (cached) return cached;
    const city = input.cityId
      ? await this.prisma.city.findUnique({ where: { id: input.cityId } })
      : input.lat != null && input.lng != null
        ? (await this.prisma.city.findMany()).sort((a, b) => haversineDistanceMeters({ latitude: input.lat!, longitude: input.lng! }, { latitude: a.latitude, longitude: a.longitude }) - haversineDistanceMeters({ latitude: input.lat!, longitude: input.lng! }, { latitude: b.latitude, longitude: b.longitude }))[0]
        : null;
    const cityId = city?.id ?? input.cityId ?? null;
    if (!cityId) return { cityId: null, cells: [], trails: [], zones: [], eligibleTargets: [], rules: await this.rules(null) };
    const [cells, trails, zones, rules] = await Promise.all([
      cityId ? this.prisma.territoryCell.findMany({ where: { cityId }, take: 300 }) : [],
      cityId ? this.prisma.trail.findMany({ where: { cityId }, take: 50 }) : [],
      cityId ? this.prisma.territory.findMany({ where: { cityId }, take: 50 }) : [],
      this.rules(cityId),
    ]);
    const userPoint = input.lat != null && input.lng != null ? { latitude: input.lat, longitude: input.lng } : null;
    const nearbyCells = userPoint ? cells.filter((cell) => haversineDistanceMeters(userPoint, { latitude: cell.centerLat, longitude: cell.centerLng }) <= radius) : cells;
    const nearbyTrails = userPoint ? trails.filter((trail) => nearestPointDistanceMeters(userPoint, lineStringToCoordinates(trail.geoJsonPath as never)) <= radius) : trails;
    const nearbyZones = userPoint ? zones.filter((zone) => this.polygonDistanceMeters(userPoint, polygonToCoordinates(zone.geoJsonPolygon as never)) <= radius) : zones;
    const eligibleTargets = [
      ...nearbyCells.map((cell) => ({
        id: cell.id,
        type: "CELL" as const,
        name: cell.gridKey,
        distanceMeters: userPoint ? Math.round(haversineDistanceMeters(userPoint, { latitude: cell.centerLat, longitude: cell.centerLng })) : 0,
        state: this.stateFor({ ownerTeamId: cell.ownerTeamId, userTeamId: input.userTeamId, status: cell.status, protectionExpiresAt: cell.protectionExpiresAt, lastReinforcedAt: cell.lastReinforcedAt, rules }),
      })),
      ...nearbyTrails.map((trail) => ({
        id: trail.id,
        type: "TRAIL" as const,
        name: trail.name,
        distanceMeters: userPoint ? Math.round(nearestPointDistanceMeters(userPoint, lineStringToCoordinates(trail.geoJsonPath as never))) : 0,
        state: this.stateFor({ ownerTeamId: trail.ownerTeamId, userTeamId: input.userTeamId, status: trail.status, protectionExpiresAt: trail.protectionExpiresAt, lastReinforcedAt: trail.lastReinforcedAt, rules }),
      })),
      ...nearbyZones.map((zone) => ({
        id: zone.id,
        type: "ZONE" as const,
        name: zone.name,
        distanceMeters: userPoint ? Math.round(this.polygonDistanceMeters(userPoint, polygonToCoordinates(zone.geoJsonPolygon as never))) : 0,
        state: this.stateFor({ ownerTeamId: zone.controlledByTeamId, userTeamId: input.userTeamId, status: zone.status, protectionExpiresAt: zone.protectionExpiresAt, lastReinforcedAt: zone.lastReinforcedAt, rules }),
      })),
    ].sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 8);
    const state: MapStateDto = {
      cityId,
      cells: nearbyCells.map((cell) => this.toCellDto(cell, input.userTeamId, rules)),
      trails: nearbyTrails.map((trail) => ({
        id: trail.id,
        cityId: trail.cityId,
        name: trail.name,
        description: trail.description,
        difficulty: trail.difficulty,
        distanceMeters: trail.distanceMeters,
        estimatedDurationMinutes: trail.estimatedDurationMinutes,
        geoJsonPath: trail.geoJsonPath as never,
        source: trail.source,
        ownerTeamId: trail.ownerTeamId,
        controlStrength: trail.controlStrength,
        status: this.stateFor({ ownerTeamId: trail.ownerTeamId, userTeamId: input.userTeamId, status: trail.status, protectionExpiresAt: trail.protectionExpiresAt, lastReinforcedAt: trail.lastReinforcedAt, rules }),
        completionThreshold: rules.trailCompletionThreshold,
      })),
      zones: nearbyZones.map((zone) => ({
        id: zone.id,
        cityId: zone.cityId,
        name: zone.name,
        geoJsonPolygon: zone.geoJsonPolygon as never,
        controlledByTeamId: zone.controlledByTeamId,
        controlStrength: zone.controlStrength,
        status: this.stateFor({ ownerTeamId: zone.controlledByTeamId, userTeamId: input.userTeamId, status: zone.status, protectionExpiresAt: zone.protectionExpiresAt, lastReinforcedAt: zone.lastReinforcedAt, rules }),
        holdSeconds: zone.holdSeconds,
        protectionExpiresAt: zone.protectionExpiresAt?.toISOString() ?? null,
      })),
      eligibleTargets,
      rules,
    };
    await this.cache.set(cacheKey, state, GPS_RULES.mapStateTtlSeconds);
    return state;
  }

  async nearby(input: { lat: number; lng: number; radius?: number; userTeamId?: string | null }) {
    return this.mapState(input);
  }

  async teamSummary(teamId: string): Promise<TerritorySummaryDto> {
    const [cellsOwned, trailsOwned, zonesOwned, points] = await Promise.all([
      this.prisma.territoryCell.count({ where: { ownerTeamId: teamId } }),
      this.prisma.trail.count({ where: { ownerTeamId: teamId } }),
      this.prisma.territory.count({ where: { controlledByTeamId: teamId } }),
      this.prisma.territoryEvent.aggregate({ where: { teamId }, _sum: { pointsAwarded: true } }),
    ]);
    const controlStrength = await this.prisma.territoryCell.aggregate({ where: { ownerTeamId: teamId }, _sum: { controlStrength: true } });
    return { teamId, cellsOwned, trailsOwned, zonesOwned, controlStrength: controlStrength._sum.controlStrength ?? 0, points: points._sum.pointsAwarded ?? 0 };
  }

  async cityLeaderboard(cityId: string): Promise<CityLeaderboardEntryDto[]> {
    const cacheKey = `leaderboard:city:${cityId}`;
    const cached = await this.cache.get<CityLeaderboardEntryDto[]>(cacheKey);
    if (cached) return cached;
    const city = await this.prisma.city.findUnique({ where: { id: cityId } });
    const teams = await this.prisma.team.findMany({ where: city ? { city: city.name, country: city.country } : {} });
    const rows = await Promise.all(teams.map(async (team) => {
      const summary = await this.teamSummary(team.id);
      return { name: team.name, color: team.color, cityId, city: city?.name ?? team.city, country: city?.country ?? team.country, ...summary };
    }));
    const leaderboard = rows.sort((a, b) => b.points - a.points);
    await this.cache.set(cacheKey, leaderboard, GPS_RULES.leaderboardTtlSeconds);
    return leaderboard;
  }

  async conquestHistory(userId: string, limit = 50): Promise<TerritoryEventDto[]> {
    const events = await this.prisma.territoryEvent.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: limit });
    return events.map(this.toEventDto);
  }

  async adminMetrics(): Promise<AdminTerritoryMetricsDto> {
    const rules = await this.rules(null);
    const vulnerabilityCutoff = new Date(Date.now() - rules.vulnerabilityHours * 3_600_000);
    const [teams, recentEvents, vulnerableCells, vulnerableTrails, vulnerableZones, suspicious] = await Promise.all([
      this.prisma.team.findMany(),
      this.prisma.territoryEvent.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      this.prisma.territoryCell.findMany({ where: { ownerTeamId: { not: null }, OR: [{ lastReinforcedAt: null }, { lastReinforcedAt: { lte: vulnerabilityCutoff } }] }, take: 50 }),
      this.prisma.trail.findMany({ where: { ownerTeamId: { not: null }, OR: [{ lastReinforcedAt: null }, { lastReinforcedAt: { lte: vulnerabilityCutoff } }] }, take: 50 }),
      this.prisma.territory.findMany({ where: { controlledByTeamId: { not: null }, OR: [{ lastReinforcedAt: null }, { lastReinforcedAt: { lte: vulnerabilityCutoff } }] }, take: 50 }),
      this.prisma.suspiciousActivity.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    ]);
    const ownershipByTeam = await Promise.all(teams.map(async (team) => {
      const summary = await this.teamSummary(team.id);
      return { teamId: team.id, teamName: team.name, color: team.color, cells: summary.cellsOwned, trails: summary.trailsOwned, zones: summary.zonesOwned, points: summary.points };
    }));
    return {
      claimedCellCountByTeam: ownershipByTeam.map(({ teamId, teamName, color, cells }) => ({ teamId, teamName, color, count: cells })),
      ownershipByTeam,
      recentEvents: recentEvents.map(this.toEventDto),
      vulnerable: [
        ...vulnerableCells.map((cell) => ({ id: cell.id, type: "CELL" as const, name: cell.gridKey, ownerTeamId: cell.ownerTeamId, controlStrength: cell.controlStrength })),
        ...vulnerableTrails.map((trail) => ({ id: trail.id, type: "TRAIL" as const, name: trail.name, ownerTeamId: trail.ownerTeamId, controlStrength: trail.controlStrength })),
        ...vulnerableZones.map((zone) => ({ id: zone.id, type: "ZONE" as const, name: zone.name, ownerTeamId: zone.controlledByTeamId, controlStrength: zone.controlStrength })),
      ],
      suspicious: suspicious.map((item) => ({ id: item.id, userId: item.userId, runId: item.runId, reason: item.reason, severity: item.severity, createdAt: item.createdAt.toISOString() })),
    };
  }

  private async applyOwnership(input: { target: OwnershipTarget; userId: string; teamId: string; runId: string; rules: CaptureRuleConfigDto; now: Date }): Promise<TerritoryEventDto | null> {
    const { target, userId, teamId, runId, rules, now } = input;
    if (target.protectionExpiresAt && target.protectionExpiresAt > now && target.ownerTeamId !== teamId) {
      return this.createEvent({ target, userId, teamId, runId, type: "CONTEST", pointsAwarded: 0 });
    }
    const isVulnerable = this.isVulnerable(target.lastReinforcedAt, rules, now) && Boolean(target.ownerTeamId);
    const type = !target.ownerTeamId ? "CLAIM" : target.ownerTeamId === teamId ? "REINFORCE" : target.controlStrength < rules.stealThreshold || isVulnerable ? "STEAL" : "CONTEST";
    const pointsAwarded = target.kind === "CELL"
      ? type === "STEAL" ? SCORE.STEAL_CELL : type === "REINFORCE" ? SCORE.REINFORCE_CELL : type === "CLAIM" ? SCORE.CLAIM_CELL + SCORE.EXPLORE_CELL : 0
      : type === "REINFORCE" ? SCORE.REINFORCE_CELL : target.kind === "TRAIL" ? SCORE.COMPLETE_TRAIL : SCORE.CAPTURE_ZONE;
    if (type !== "CONTEST") {
      const update: { ownerTeamId: string; controlStrength: number; status: string; lastCapturedAt?: Date; lastReinforcedAt: Date; protectionExpiresAt: Date } = {
        ownerTeamId: teamId,
        controlStrength: Math.min(100, (type === "STEAL" || type === "CLAIM" ? 40 : target.controlStrength) + pointsAwarded),
        status: target.ownerTeamId ? "PROTECTED_COOLDOWN" : "PROTECTED_COOLDOWN",
        lastReinforcedAt: now,
        protectionExpiresAt: new Date(now.getTime() + rules.cooldownMinutes * 60_000),
      };
      if (type === "STEAL" || type === "CLAIM") update.lastCapturedAt = now;
      await this.updateTarget(target, update);
    } else {
      await this.updateTarget(target, { status: "CONTESTED" });
    }
    return this.createEvent({ target, userId, teamId, runId, type, pointsAwarded });
  }

  private async createEvent(input: { target: OwnershipTarget; userId: string; teamId: string; runId: string; type: "CLAIM" | "STEAL" | "REINFORCE" | "CONTEST"; pointsAwarded: number }) {
    const event = await this.prisma.territoryEvent.create({
      data: {
        userId: input.userId,
        teamId: input.teamId,
        runId: input.runId,
        type: input.type,
        previousOwnerTeamId: input.target.ownerTeamId,
        newOwnerTeamId: input.type === "CONTEST" ? input.target.ownerTeamId : input.teamId,
        pointsAwarded: input.pointsAwarded,
        ...(input.target.kind === "CELL" ? { territoryCellId: input.target.id } : {}),
        ...(input.target.kind === "TRAIL" ? { trailId: input.target.id } : {}),
        ...(input.target.kind === "ZONE" ? { territoryId: input.target.id } : {}),
      },
    });
    return this.toEventDto(event);
  }

  private updateTarget(target: OwnershipTarget, data: { ownerTeamId?: string; controlStrength?: number; status?: string; lastCapturedAt?: Date; lastReinforcedAt?: Date; protectionExpiresAt?: Date }) {
    const common: Record<string, unknown> = {};
    if (data.controlStrength !== undefined) common.controlStrength = data.controlStrength;
    if (data.status !== undefined) common.status = data.status;
    if (data.lastCapturedAt !== undefined) common.lastCapturedAt = data.lastCapturedAt;
    if (data.lastReinforcedAt !== undefined) common.lastReinforcedAt = data.lastReinforcedAt;
    if (data.protectionExpiresAt !== undefined) common.protectionExpiresAt = data.protectionExpiresAt;
    if (target.kind === "CELL") {
      if (data.ownerTeamId !== undefined) common.ownerTeamId = data.ownerTeamId;
      return this.prisma.territoryCell.update({ where: { id: target.id }, data: common as never });
    }
    if (target.kind === "TRAIL") {
      if (data.ownerTeamId !== undefined) common.ownerTeamId = data.ownerTeamId;
      return this.prisma.trail.update({ where: { id: target.id }, data: common as never });
    }
    if (data.ownerTeamId !== undefined) common.controlledByTeamId = data.ownerTeamId;
    return this.prisma.territory.update({ where: { id: target.id }, data: common as never });
  }

  private stateFor(input: { ownerTeamId: string | null; userTeamId: string | null | undefined; status?: string; protectionExpiresAt?: Date | null; lastReinforcedAt?: Date | null; rules: CaptureRuleConfigDto }): TerritoryGameplayStatus {
    const now = new Date();
    if (input.protectionExpiresAt && input.protectionExpiresAt > now) return "PROTECTED_COOLDOWN";
    if (input.status === "CONTESTED" || input.status === "CAPTURING") return input.status;
    if (!input.ownerTeamId) return "NEUTRAL";
    if (this.isVulnerable(input.lastReinforcedAt ?? null, input.rules, now)) return "VULNERABLE";
    return input.ownerTeamId === input.userTeamId ? "OWNED_BY_MY_TEAM" : "OWNED_BY_ENEMY";
  }

  private toCellDto = (cell: { id: string; cityId: string; h3Index: string | null; gridKey: string; centerLat: number; centerLng: number; polygonGeoJson: unknown; ownerTeamId: string | null; controlStrength: number; status: string; lastCapturedAt: Date | null; lastReinforcedAt: Date | null; protectionExpiresAt: Date | null }, userTeamId: string | null | undefined, rules: CaptureRuleConfigDto): TerritoryCellDto => ({
    id: cell.id,
    cityId: cell.cityId,
    h3Index: cell.h3Index,
    gridKey: cell.gridKey,
    centerLat: cell.centerLat,
    centerLng: cell.centerLng,
    polygonGeoJson: cell.polygonGeoJson as never,
    ownerTeamId: cell.ownerTeamId,
    controlStrength: cell.controlStrength,
    status: this.stateFor({ ownerTeamId: cell.ownerTeamId, userTeamId, status: cell.status, protectionExpiresAt: cell.protectionExpiresAt, lastReinforcedAt: cell.lastReinforcedAt, rules }),
    lastCapturedAt: cell.lastCapturedAt?.toISOString() ?? null,
    lastReinforcedAt: cell.lastReinforcedAt?.toISOString() ?? null,
    protectionExpiresAt: cell.protectionExpiresAt?.toISOString() ?? null,
  });

  private toEventDto = (event: { id: string; userId: string; teamId: string; territoryCellId: string | null; trailId: string | null; territoryId: string | null; runId: string; type: string; previousOwnerTeamId: string | null; newOwnerTeamId: string | null; pointsAwarded: number; createdAt: Date }): TerritoryEventDto => ({
    id: event.id,
    userId: event.userId,
    teamId: event.teamId,
    territoryCellId: event.territoryCellId,
    trailId: event.trailId,
    territoryId: event.territoryId,
    runId: event.runId,
    type: event.type as never,
    previousOwnerTeamId: event.previousOwnerTeamId,
    newOwnerTeamId: event.newOwnerTeamId,
    pointsAwarded: event.pointsAwarded,
    createdAt: event.createdAt.toISOString(),
  });

  private durationSeconds(trace: GpsPoint[]) {
    const first = trace[0];
    const last = trace[trace.length - 1];
    if (!first || !last) return 0;
    return Math.max(1, Math.round((new Date(last.timestamp).getTime() - new Date(first.timestamp).getTime()) / 1000));
  }

  private isVulnerable(lastReinforcedAt: Date | null, rules: CaptureRuleConfigDto, now: Date) {
    if (!lastReinforcedAt) return true;
    return (now.getTime() - lastReinforcedAt.getTime()) / 3_600_000 >= rules.vulnerabilityHours;
  }

  private polygonDistanceMeters(point: { latitude: number; longitude: number }, polygon: { latitude: number; longitude: number }[]) {
    if (polygon.length === 0) return Number.POSITIVE_INFINITY;
    return Math.min(...polygon.map((polygonPoint) => haversineDistanceMeters(point, polygonPoint)));
  }

  private async cacheVersion(cityId: string | null) {
    const key = `territory:version:${cityId ?? "global"}`;
    const version = await this.cache.get<number>(key);
    return version ?? 0;
  }

  private async invalidate(cityId: string) {
    await Promise.all([
      this.cache.del(`leaderboard:city:${cityId}`),
      this.cache.del("admin:stats:overview"),
      this.cache.del("admin:territory:metrics"),
      this.cache.set(`territory:version:${cityId}`, Date.now(), GPS_RULES.adminTtlSeconds),
    ]);
  }
}
