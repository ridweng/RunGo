import { FinishRunUseCase } from "../src/application/use-cases/run.use-cases";

describe("FinishRunUseCase territory hardening", () => {
  it("does not double-award points when a run is already finished during write", async () => {
    const users = { findById: jest.fn().mockResolvedValue({ id: "user-1", isActive: true, teamId: "team-1" }) };
    const cities = { findById: jest.fn().mockResolvedValue({ id: "city-1", name: "London", country: "United Kingdom" }) };
    const trails = { findEntitiesByCity: jest.fn().mockResolvedValue([]) };
    const territories = { findEntitiesByCity: jest.fn().mockResolvedValue([]), setControlledByTeam: jest.fn() };
    const runs = {
      findById: jest.fn().mockResolvedValue({ id: "run-1", userId: "user-1", cityId: "city-1", status: "STARTED" }),
      finish: jest.fn().mockRejectedValue(new Error("RUN_ALREADY_FINISHED")),
    };
    const conquests = { createMany: jest.fn() };
    const metrics = { record: jest.fn() };
    const territoryGameplay = {
      validateTrace: jest.fn().mockReturnValue([]),
      recordSuspicious: jest.fn(),
      finishRun: jest.fn(),
    };
    const useCase = new FinishRunUseCase(
      users as never,
      cities as never,
      trails as never,
      territories as never,
      runs as never,
      conquests as never,
      metrics as never,
      territoryGameplay as never,
      false,
    );

    await expect(useCase.execute({
      userId: "user-1",
      runId: "run-1",
      gpsTrace: [
        { latitude: 51.5, longitude: -0.1, timestamp: "2026-04-28T10:00:00.000Z" },
        { latitude: 51.5005, longitude: -0.0995, timestamp: "2026-04-28T10:00:30.000Z" },
        { latitude: 51.501, longitude: -0.099, timestamp: "2026-04-28T10:01:00.000Z" },
      ],
    })).rejects.toMatchObject({ message: "Run is already finished" });

    expect(conquests.createMany).not.toHaveBeenCalled();
    expect(territoryGameplay.finishRun).not.toHaveBeenCalled();
  });

  it("rejects simulated runs for normal users and disabled environments", async () => {
    const baseDeps = {
      cities: { findById: jest.fn().mockResolvedValue({ id: "city-1", name: "London", country: "United Kingdom" }) },
      trails: { findEntitiesByCity: jest.fn().mockResolvedValue([]) },
      territories: { findEntitiesByCity: jest.fn().mockResolvedValue([]), setControlledByTeam: jest.fn() },
      runs: { findById: jest.fn().mockResolvedValue({ id: "run-1", userId: "user-1", cityId: "city-1", status: "STARTED" }) },
      conquests: { createMany: jest.fn().mockResolvedValue([]) },
      metrics: { record: jest.fn() },
      territoryGameplay: { validateTrace: jest.fn().mockReturnValue([]), recordSuspicious: jest.fn(), finishRun: jest.fn() },
    };
    const gpsTrace = [
      { latitude: 51.5, longitude: -0.1, timestamp: "2026-04-28T10:00:00.000Z" },
      { latitude: 51.5005, longitude: -0.0995, timestamp: "2026-04-28T10:00:30.000Z" },
    ];

    const normalUserUseCase = new FinishRunUseCase(
      { findById: jest.fn().mockResolvedValue({ id: "user-1", isActive: true, teamId: "team-1", canUseDevGpsSimulator: false }) } as never,
      baseDeps.cities as never,
      baseDeps.trails as never,
      baseDeps.territories as never,
      baseDeps.runs as never,
      baseDeps.conquests as never,
      baseDeps.metrics as never,
      baseDeps.territoryGameplay as never,
      true,
    );

    await expect(normalUserUseCase.execute({ userId: "user-1", runId: "run-1", gpsTrace, locationSource: "SIMULATED", isDevSimulated: true })).rejects.toMatchObject({
      message: "Simulated GPS traces are not allowed for this account or environment.",
    });

    const disabledEnvUseCase = new FinishRunUseCase(
      { findById: jest.fn().mockResolvedValue({ id: "user-1", isActive: true, teamId: "team-1", canUseDevGpsSimulator: true }) } as never,
      baseDeps.cities as never,
      baseDeps.trails as never,
      baseDeps.territories as never,
      baseDeps.runs as never,
      baseDeps.conquests as never,
      baseDeps.metrics as never,
      baseDeps.territoryGameplay as never,
      false,
    );

    await expect(disabledEnvUseCase.execute({ userId: "user-1", runId: "run-1", gpsTrace, locationSource: "SIMULATED", isDevSimulated: true })).rejects.toMatchObject({
      message: "Simulated GPS traces are not allowed for this account or environment.",
    });
  });

  it("allows simulated runs only for the authorized dev user when enabled", async () => {
    const users = { findById: jest.fn().mockResolvedValue({ id: "user-1", isActive: true, teamId: "team-1", canUseDevGpsSimulator: true }) };
    const cities = { findById: jest.fn().mockResolvedValue({ id: "city-1", name: "London", country: "United Kingdom" }) };
    const trails = { findEntitiesByCity: jest.fn().mockResolvedValue([]) };
    const territories = { findEntitiesByCity: jest.fn().mockResolvedValue([]), setControlledByTeam: jest.fn() };
    const runs = {
      findById: jest.fn().mockResolvedValue({ id: "run-1", userId: "user-1", cityId: "city-1", status: "STARTED" }),
      finish: jest.fn().mockResolvedValue({ id: "run-1", userId: "user-1", cityId: "city-1", distanceMeters: 1000, durationSeconds: 300, averagePace: 300, locationSource: "SIMULATED", isDevSimulated: true }),
    };
    const conquests = { createMany: jest.fn().mockResolvedValue([]) };
    const metrics = { record: jest.fn() };
    const territoryGameplay = {
      validateTrace: jest.fn().mockReturnValue([]),
      recordSuspicious: jest.fn(),
      finishRun: jest.fn().mockResolvedValue({ averagePace: 0, durationSeconds: 0, distanceMeters: 0, pointsAwarded: 0, suspicious: false, conquered: [], reinforced: [], stolen: [], contested: [], runId: "run-1" }),
    };

    const useCase = new FinishRunUseCase(
      users as never,
      cities as never,
      trails as never,
      territories as never,
      runs as never,
      conquests as never,
      metrics as never,
      territoryGameplay as never,
      true,
    );

    await useCase.execute({
      userId: "user-1",
      runId: "run-1",
      locationSource: "SIMULATED",
      isDevSimulated: true,
      gpsTrace: [
        { latitude: 51.5, longitude: -0.1, timestamp: "2026-04-28T10:00:00.000Z" },
        { latitude: 51.5005, longitude: -0.0995, timestamp: "2026-04-28T10:00:30.000Z" },
      ],
    });

    expect(runs.finish).toHaveBeenCalledWith(expect.objectContaining({ locationSource: "SIMULATED", isDevSimulated: true }));
  });
});
