import { GpsConquestPolicy } from "../src/domain/services/gps-conquest-policy";
import type { TrailEntity } from "../src/domain/entities/trail.entity";
import type { TerritoryEntity } from "../src/domain/entities/territory.entity";

describe("GpsConquestPolicy", () => {
  it("matches a trace close to a trail and inside a territory", () => {
    const policy = new GpsConquestPolicy();
    const trail: TrailEntity = {
      id: "trail-1",
      cityId: "city-1",
      name: "Test Trail",
      description: "Test",
      difficulty: "EASY",
      distanceMeters: 300,
      estimatedDurationMinutes: 3,
      source: "test",
      createdAt: new Date(),
      geoJsonPath: {
        type: "LineString",
        coordinates: [
          [-0.1, 51.5],
          [-0.099, 51.501],
          [-0.098, 51.502],
        ],
      },
    };
    const territory: TerritoryEntity = {
      id: "territory-1",
      cityId: "city-1",
      name: "Test Territory",
      controlledByTeamId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      geoJsonPolygon: {
        type: "Polygon",
        coordinates: [
          [
            [-0.101, 51.499],
            [-0.097, 51.499],
            [-0.097, 51.503],
            [-0.101, 51.503],
            [-0.101, 51.499],
          ],
        ],
      },
    };

    const result = policy.validate(
      [
        { latitude: 51.5, longitude: -0.1, timestamp: new Date().toISOString() },
        { latitude: 51.501, longitude: -0.099, timestamp: new Date().toISOString() },
        { latitude: 51.502, longitude: -0.098, timestamp: new Date().toISOString() },
      ],
      [trail],
      [territory],
    );

    expect(result.matchedTrailIds).toEqual(["trail-1"]);
    expect(result.matchedTerritoryIds).toEqual(["territory-1"]);
    expect(result.distanceMeters).toBeGreaterThan(100);
  });
});
