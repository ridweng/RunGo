import { TerritoryGameplayService } from "../src/application/services/territory-gameplay.service";

function createService() {
  const cache = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    del: jest.fn().mockResolvedValue(undefined),
  };
  const prisma = {
    captureRuleConfig: { findFirst: jest.fn().mockResolvedValue(null) },
    run: { findFirst: jest.fn().mockResolvedValue(null) },
    territoryCell: {
      upsert: jest.fn(),
      update: jest.fn().mockResolvedValue(undefined),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      aggregate: jest.fn().mockResolvedValue({ _sum: { controlStrength: 0 } }),
    },
    trail: {
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue(undefined),
      count: jest.fn().mockResolvedValue(0),
    },
    territory: {
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue(undefined),
      count: jest.fn().mockResolvedValue(0),
    },
    territoryEvent: {
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      aggregate: jest.fn().mockResolvedValue({ _sum: { pointsAwarded: 0 } }),
    },
    suspiciousActivity: {
      create: jest.fn().mockResolvedValue(undefined),
      findMany: jest.fn().mockResolvedValue([]),
    },
    city: {
      findUnique: jest.fn().mockResolvedValue({ id: "city-1", name: "London", country: "United Kingdom", latitude: 51.5, longitude: -0.1 }),
      findMany: jest.fn().mockResolvedValue([]),
    },
    team: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const service = new TerritoryGameplayService(prisma as never, cache as never);
  return { service, prisma, cache };
}

function point(latitude: number, longitude: number, timestamp: string) {
  return { latitude, longitude, timestamp, accuracyMeters: 12 };
}

function eventFactory(overrides: Record<string, unknown> = {}) {
  return {
    id: "event-1",
    userId: "user-1",
    teamId: "team-1",
    territoryCellId: "cell-1",
    trailId: null,
    territoryId: null,
    runId: "run-1",
    type: "CLAIM",
    previousOwnerTeamId: null,
    newOwnerTeamId: "team-1",
    pointsAwarded: 15,
    createdAt: new Date(),
    ...overrides,
  };
}

describe("TerritoryGameplayService", () => {
  it("claims a neutral cell", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: null,
      controlStrength: 0,
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    });
    prisma.territoryEvent.create.mockResolvedValue(eventFactory());

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.5004, -0.0998, "2026-04-28T10:00:20.000Z"),
        point(51.5008, -0.0996, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result.conquered.length).toBeGreaterThanOrEqual(1);
    expect(result.pointsAwarded).toBeGreaterThanOrEqual(15);
    expect(prisma.territoryCell.update).toHaveBeenCalled();
  });

  it("reinforces an owned cell", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: "team-1",
      controlStrength: 20,
      protectionExpiresAt: null,
      lastReinforcedAt: new Date(Date.now() - 60_000),
    });
    prisma.territoryEvent.create.mockResolvedValue(eventFactory({ type: "REINFORCE", previousOwnerTeamId: "team-1", pointsAwarded: 3 }));

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.5004, -0.0998, "2026-04-28T10:00:20.000Z"),
        point(51.5008, -0.0996, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result.reinforced.length).toBeGreaterThanOrEqual(1);
    expect(result.pointsAwarded).toBeGreaterThanOrEqual(3);
  });

  it("steals an enemy cell when below steal threshold", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: "team-2",
      controlStrength: 40,
      protectionExpiresAt: null,
      lastReinforcedAt: new Date(Date.now() - 60_000),
    });
    prisma.territoryEvent.create.mockResolvedValue(eventFactory({ type: "STEAL", previousOwnerTeamId: "team-2", pointsAwarded: 25 }));

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.5004, -0.0998, "2026-04-28T10:00:20.000Z"),
        point(51.5008, -0.0996, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result.stolen.length).toBeGreaterThanOrEqual(1);
  });

  it("cooldown prevents an immediate steal", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: "team-2",
      controlStrength: 30,
      protectionExpiresAt: new Date(Date.now() + 10 * 60_000),
      lastReinforcedAt: new Date(),
    });
    prisma.territoryEvent.create.mockResolvedValue(eventFactory({ type: "CONTEST", previousOwnerTeamId: "team-2", newOwnerTeamId: "team-2", pointsAwarded: 0 }));

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.5004, -0.0998, "2026-04-28T10:00:20.000Z"),
        point(51.5008, -0.0996, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result.contested.length).toBeGreaterThanOrEqual(1);
    expect(prisma.territoryCell.update).not.toHaveBeenCalled();
  });

  it("allows stealing vulnerable territory above steal threshold", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: "team-2",
      controlStrength: 90,
      protectionExpiresAt: null,
      lastReinforcedAt: new Date(Date.now() - 80 * 3_600_000),
    });
    prisma.territoryEvent.create.mockResolvedValue(eventFactory({ type: "STEAL", previousOwnerTeamId: "team-2", pointsAwarded: 25 }));

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.5004, -0.0998, "2026-04-28T10:00:20.000Z"),
        point(51.5008, -0.0996, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result.stolen.length).toBeGreaterThanOrEqual(1);
  });

  it("does not conquer a trail below threshold", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: null,
      controlStrength: 0,
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    });
    prisma.trail.findMany.mockResolvedValue([{
      id: "trail-1",
      cityId: "city-1",
      name: "Trail",
      description: "",
      difficulty: "EASY",
      distanceMeters: 1000,
      estimatedDurationMinutes: 10,
      geoJsonPath: { type: "LineString", coordinates: [[-0.2, 51.6], [-0.19, 51.61]] },
      source: "seed",
      ownerTeamId: null,
      controlStrength: 0,
      status: "NEUTRAL",
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    }]);
    prisma.territoryEvent.create.mockResolvedValue(eventFactory());

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.5004, -0.0998, "2026-04-28T10:00:20.000Z"),
        point(51.5008, -0.0996, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result.conquered.some((event) => event.trailId === "trail-1")).toBe(false);
  });

  it("conquers a trail above threshold", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: null,
      controlStrength: 0,
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    });
    prisma.trail.findMany.mockResolvedValue([{
      id: "trail-1",
      cityId: "city-1",
      name: "Trail",
      description: "",
      difficulty: "EASY",
      distanceMeters: 100,
      estimatedDurationMinutes: 10,
      geoJsonPath: { type: "LineString", coordinates: [[-0.1, 51.5], [-0.0998, 51.5004], [-0.0996, 51.5008]] },
      source: "seed",
      ownerTeamId: null,
      controlStrength: 0,
      status: "NEUTRAL",
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    }]);
    prisma.territoryEvent.create.mockImplementation(async (input: { data: Record<string, unknown> }) =>
      eventFactory({
        id: input.data.trailId ? "event-trail" : "event-cell",
        territoryCellId: (input.data.territoryCellId as string | null | undefined) ?? null,
        trailId: (input.data.trailId as string | null | undefined) ?? null,
        territoryId: (input.data.territoryId as string | null | undefined) ?? null,
        type: (input.data.type as string | undefined) ?? "CLAIM",
        pointsAwarded: (input.data.pointsAwarded as number | undefined) ?? 15,
      }),
    );

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.5004, -0.0998, "2026-04-28T10:00:20.000Z"),
        point(51.5008, -0.0996, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result.conquered.some((event) => event.trailId === "trail-1")).toBe(true);
  });

  it("does not capture a zone below hold threshold", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: null,
      controlStrength: 0,
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    });
    prisma.territory.findMany.mockResolvedValue([{
      id: "zone-1",
      cityId: "city-1",
      name: "Zone",
      geoJsonPolygon: { type: "Polygon", coordinates: [[[-0.101, 51.499], [-0.097, 51.499], [-0.097, 51.503], [-0.101, 51.503], [-0.101, 51.499]]] },
      controlledByTeamId: null,
      controlStrength: 0,
      status: "NEUTRAL",
      holdSeconds: 30,
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    }]);
    prisma.territoryEvent.create.mockResolvedValue(eventFactory());

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.501, -0.099, "2026-04-28T10:00:10.000Z"),
        point(51.502, -0.098, "2026-04-28T10:00:20.000Z"),
      ],
    });

    expect(result.conquered.some((event) => event.territoryId === "zone-1")).toBe(false);
  });

  it("captures a zone above hold threshold", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: null,
      controlStrength: 0,
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    });
    prisma.territory.findMany.mockResolvedValue([{
      id: "zone-1",
      cityId: "city-1",
      name: "Zone",
      geoJsonPolygon: { type: "Polygon", coordinates: [[[-0.101, 51.499], [-0.097, 51.499], [-0.097, 51.503], [-0.101, 51.503], [-0.101, 51.499]]] },
      controlledByTeamId: null,
      controlStrength: 0,
      status: "NEUTRAL",
      holdSeconds: 30,
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    }]);
    prisma.territoryEvent.create.mockImplementation(async (input: { data: Record<string, unknown> }) =>
      eventFactory({
        id: input.data.territoryId ? "event-zone" : "event-cell",
        territoryCellId: (input.data.territoryCellId as string | null | undefined) ?? null,
        trailId: (input.data.trailId as string | null | undefined) ?? null,
        territoryId: (input.data.territoryId as string | null | undefined) ?? null,
        type: (input.data.type as string | undefined) ?? "CLAIM",
        pointsAwarded: (input.data.pointsAwarded as number | undefined) ?? 15,
      }),
    );

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.501, -0.099, "2026-04-28T10:00:20.000Z"),
        point(51.502, -0.098, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result.conquered.some((event) => event.territoryId === "zone-1")).toBe(true);
  });

  it("flags impossible speed as suspicious", () => {
    const { service } = createService();
    const reasons = service.validateTrace([
      point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
      point(52.5, -0.1, "2026-04-28T10:00:05.000Z"),
      point(52.6, -0.1, "2026-04-28T10:00:10.000Z"),
    ]);

    expect(reasons).toEqual(expect.arrayContaining(["IMPOSSIBLE_SPEED_SPIKE", "HUGE_GPS_JUMP", "UNREALISTIC_RUN_METRICS"]));
  });

  it("returns a conquest summary shape", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.upsert.mockResolvedValue({
      id: "cell-1",
      cityId: "city-1",
      ownerTeamId: null,
      controlStrength: 0,
      protectionExpiresAt: null,
      lastReinforcedAt: null,
    });
    prisma.territoryEvent.create.mockResolvedValue(eventFactory());

    const result = await service.finishRun({
      userId: "user-1",
      teamId: "team-1",
      cityId: "city-1",
      runId: "run-1",
      trace: [
        point(51.5, -0.1, "2026-04-28T10:00:00.000Z"),
        point(51.5004, -0.0998, "2026-04-28T10:00:20.000Z"),
        point(51.5008, -0.0996, "2026-04-28T10:00:40.000Z"),
      ],
    });

    expect(result).toEqual(expect.objectContaining({
      runId: "run-1",
      conquered: expect.any(Array),
      reinforced: expect.any(Array),
      stolen: expect.any(Array),
      contested: expect.any(Array),
      suspicious: expect.any(Boolean),
      pointsAwarded: expect.any(Number),
    }));
  });

  it("returns an empty map state when nothing is nearby", async () => {
    const { service, prisma } = createService();
    prisma.territoryCell.findMany.mockResolvedValue([{
      id: "cell-1",
      cityId: "city-1",
      h3Index: null,
      gridKey: "100:100",
      centerLat: 53,
      centerLng: -1,
      polygonGeoJson: { type: "Polygon", coordinates: [[]] },
      ownerTeamId: null,
      controlStrength: 0,
      status: "NEUTRAL",
      lastCapturedAt: null,
      lastReinforcedAt: null,
      protectionExpiresAt: null,
    }]);
    prisma.trail.findMany.mockResolvedValue([]);
    prisma.territory.findMany.mockResolvedValue([]);

    const result = await service.mapState({ cityId: "city-1", lat: 51.5, lng: -0.1, radius: 100, userTeamId: "team-1" });

    expect(result.cells).toHaveLength(0);
    expect(result.eligibleTargets).toHaveLength(0);
  });

  it("summarizes leaderboard points by team", async () => {
    const { service, prisma } = createService();
    prisma.team.findMany.mockResolvedValue([
      { id: "team-1", name: "Alpha", color: "#fff", city: "London", country: "United Kingdom" },
      { id: "team-2", name: "Beta", color: "#000", city: "London", country: "United Kingdom" },
    ]);
    jest.spyOn(service, "teamSummary")
      .mockResolvedValueOnce({ teamId: "team-1", cellsOwned: 3, trailsOwned: 1, zonesOwned: 1, controlStrength: 100, points: 120 })
      .mockResolvedValueOnce({ teamId: "team-2", cellsOwned: 1, trailsOwned: 0, zonesOwned: 0, controlStrength: 20, points: 40 });

    const result = await service.cityLeaderboard("city-1");

    expect(result[0]?.teamId).toBe("team-1");
    expect(result[0]?.points).toBe(120);
  });
});
