import {
  calculateTraceDistanceMeters,
  isPointInPolygon,
  lineStringToCoordinates,
  nearestPointDistanceMeters,
  polygonToCoordinates,
} from "@rungo/shared";
import type { GpsPoint, UUID } from "@rungo/types";
import type { TrailEntity } from "../entities/trail.entity";
import type { TerritoryEntity } from "../entities/territory.entity";

export type ConquestValidationResult = {
  matchedTrailIds: UUID[];
  matchedTerritoryIds: UUID[];
  distanceMeters: number;
};

export class GpsConquestPolicy {
  private readonly trailMatchDistanceMeters = 95;
  private readonly minimumTrailPointRatio = 0.6;
  private readonly minimumTerritoryPointRatio = 0.35;

  validate(trace: GpsPoint[], trails: TrailEntity[], territories: TerritoryEntity[]): ConquestValidationResult {
    if (trace.length < 2) {
      return { matchedTrailIds: [], matchedTerritoryIds: [], distanceMeters: 0 };
    }

    const distanceMeters = calculateTraceDistanceMeters(trace);
    const matchedTrailIds = trails
      .filter((trail) => this.traceCompletesTrail(trace, trail, distanceMeters))
      .map((trail) => trail.id);

    const matchedTerritoryIds = territories
      .filter((territory) => this.traceClaimsTerritory(trace, territory))
      .map((territory) => territory.id);

    return { matchedTrailIds, matchedTerritoryIds, distanceMeters };
  }

  private traceCompletesTrail(trace: GpsPoint[], trail: TrailEntity, distanceMeters: number): boolean {
    const path = lineStringToCoordinates(trail.geoJsonPath);
    const closePoints = trace.filter(
      (point) => nearestPointDistanceMeters(point, path) <= this.trailMatchDistanceMeters,
    ).length;
    const closeRatio = closePoints / trace.length;
    const enoughDistance = distanceMeters >= trail.distanceMeters * 0.45;

    return closeRatio >= this.minimumTrailPointRatio && enoughDistance;
  }

  private traceClaimsTerritory(trace: GpsPoint[], territory: TerritoryEntity): boolean {
    const polygon = polygonToCoordinates(territory.geoJsonPolygon);
    const insidePoints = trace.filter((point) => isPointInPolygon(point, polygon)).length;
    const insideRatio = insidePoints / trace.length;

    return insidePoints >= 2 && insideRatio >= this.minimumTerritoryPointRatio;
  }
}
