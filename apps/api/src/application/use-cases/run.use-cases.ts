import { calculateAveragePaceSecondsPerKm } from "@rungo/shared";
import type { ConquestDto, GpsPoint, RunDto, UUID } from "@rungo/types";
import { GpsConquestPolicy } from "../../domain/services/gps-conquest-policy";
import { ForbiddenError, NotFoundError } from "../errors";
import type {
  CityRepositoryPort,
  ConquestRepositoryPort,
  MetricsRepositoryPort,
  RunRepositoryPort,
  TerritoryRepositoryPort,
  TrailRepositoryPort,
  UserRepositoryPort,
} from "../ports/repositories";

export class StartRunUseCase {
  constructor(
    private readonly cities: CityRepositoryPort,
    private readonly runs: RunRepositoryPort,
    private readonly metrics: MetricsRepositoryPort,
  ) {}

  async execute(input: { userId: UUID; cityId: UUID }): Promise<RunDto> {
    const city = await this.cities.findById(input.cityId);
    if (!city) throw new NotFoundError("City not found");

    const run = await this.runs.start({ userId: input.userId, cityId: input.cityId, startedAt: new Date() });
    await this.metrics.record({
      type: "RUN_STARTED",
      userId: input.userId,
      country: city.country,
      city: city.name,
    });

    return run;
  }
}

export class FinishRunUseCase {
  private readonly policy = new GpsConquestPolicy();

  constructor(
    private readonly users: UserRepositoryPort,
    private readonly cities: CityRepositoryPort,
    private readonly trails: TrailRepositoryPort,
    private readonly territories: TerritoryRepositoryPort,
    private readonly runs: RunRepositoryPort,
    private readonly conquests: ConquestRepositoryPort,
    private readonly metrics: MetricsRepositoryPort,
  ) {}

  async execute(input: { userId: UUID; runId: UUID; gpsTrace: GpsPoint[] }): Promise<{ run: RunDto; conquests: ConquestDto[] }> {
    const user = await this.users.findById(input.userId);
    if (!user || !user.isActive) throw new ForbiddenError("User is inactive");
    if (!user.teamId) throw new ForbiddenError("Join a team before claiming territory");

    const run = await this.runs.findById(input.runId);
    if (!run) throw new NotFoundError("Run not found");
    if (run.userId !== input.userId) throw new ForbiddenError("Run belongs to another user");
    if (run.status !== "STARTED") throw new ForbiddenError("Run is already finished");

    const city = await this.cities.findById(run.cityId);
    if (!city) throw new NotFoundError("City not found");

    const [trails, territories] = await Promise.all([
      this.trails.findEntitiesByCity(run.cityId),
      this.territories.findEntitiesByCity(run.cityId),
    ]);

    const validation = this.policy.validate(input.gpsTrace, trails, territories);
    const endedAt = new Date();
    const firstPoint = input.gpsTrace[0];
    const lastPoint = input.gpsTrace[input.gpsTrace.length - 1];
    if (!firstPoint || !lastPoint) throw new ForbiddenError("GPS trace is too short");
    const durationSeconds = Math.max(1, Math.round((new Date(lastPoint.timestamp).getTime() - new Date(firstPoint.timestamp).getTime()) / 1000));
    const averagePace = calculateAveragePaceSecondsPerKm(validation.distanceMeters, durationSeconds);

    const finishedRun = await this.runs.finish({
      id: run.id,
      endedAt,
      distanceMeters: Math.round(validation.distanceMeters),
      durationSeconds,
      averagePace,
      gpsTrace: input.gpsTrace,
    });

    const conquests = await this.conquests.createMany({
      userId: user.id,
      teamId: user.teamId,
      runId: run.id,
      cityId: city.id,
      country: city.country,
      trailIds: validation.matchedTrailIds,
      territoryIds: validation.matchedTerritoryIds,
    });

    if (conquests.length > 0) {
      await this.metrics.record({
        type: "CONQUEST_CREATED",
        userId: user.id,
        country: city.country,
        city: city.name,
        metadata: { count: conquests.length, runId: run.id },
      });
    }

    await Promise.all(validation.matchedTerritoryIds.map((territoryId) => this.territories.setControlledByTeam(territoryId, user.teamId!)));
    await this.metrics.record({
      type: "RUN_COMPLETED",
      userId: user.id,
      country: city.country,
      city: city.name,
      metadata: { runId: run.id, distanceMeters: finishedRun.distanceMeters },
    });

    if (validation.matchedTrailIds.length > 0) {
      await this.metrics.record({
        type: "TRAIL_CONQUERED",
        userId: user.id,
        country: city.country,
        city: city.name,
        metadata: { count: validation.matchedTrailIds.length },
      });
    }

    if (validation.matchedTerritoryIds.length > 0) {
      await this.metrics.record({
        type: "TERRITORY_CONQUERED",
        userId: user.id,
        country: city.country,
        city: city.name,
        metadata: { count: validation.matchedTerritoryIds.length },
      });
    }

    return { run: finishedRun, conquests };
  }
}
