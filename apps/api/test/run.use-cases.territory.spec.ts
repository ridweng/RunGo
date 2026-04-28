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
});
