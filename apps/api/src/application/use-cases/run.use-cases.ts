import { calculateAveragePaceSecondsPerKm } from "@rungo/shared";
import type { GpsPoint, RunDto, UUID } from "@rungo/types";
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
import { TerritoryGameplayService } from "../services/territory-gameplay.service";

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
    private readonly territoryGameplay: TerritoryGameplayService,
    private readonly enableDevGpsSimulator: boolean,
  ) {}

  async execute(input: { userId: UUID; runId: UUID; gpsTrace: GpsPoint[]; locationSource?: RunDto["locationSource"]; isDevSimulated?: boolean }) {
    if (!input.gpsTrace?.length) throw new ForbiddenError("GPS trace is required");
    const user = await this.users.findById(input.userId);
    if (!user || !user.isActive) throw new ForbiddenError("User is inactive");
    if (!user.teamId) throw new ForbiddenError("Join a team before claiming territory");
    const requestedSimulated = input.locationSource === "SIMULATED" || input.isDevSimulated === true;
    if (requestedSimulated && (!this.enableDevGpsSimulator || !user.canUseDevGpsSimulator)) {
      await this.territoryGameplay.recordSuspicious({
        userId: user.id,
        reasons: ["DEV_SIMULATOR_NOT_ALLOWED"],
        metadata: { requestedSimulated, envEnabled: this.enableDevGpsSimulator, hasCapability: user.canUseDevGpsSimulator },
      });
      throw new ForbiddenError("Simulated GPS traces are not allowed for this account or environment.");
    }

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
    const suspiciousReasons = this.territoryGameplay.validateTrace(input.gpsTrace);
    if (suspiciousReasons.some((reason) => ["TOO_FEW_POINTS", "IMPOSSIBLE_SPEED_SPIKE", "HUGE_GPS_JUMP", "INVALID_TIMESTAMP_PROGRESSION", "UNREALISTIC_RUN_METRICS", "DUPLICATE_REPLAYED_TRACE"].includes(reason))) {
      await this.territoryGameplay.recordSuspicious({ userId: user.id, runId: run.id, reasons: suspiciousReasons, metadata: { points: input.gpsTrace.length, rejected: true } });
      throw new ForbiddenError("GPS trace failed validation. Move outdoors and try again.");
    }
    const endedAt = new Date();
    const firstPoint = input.gpsTrace[0];
    const lastPoint = input.gpsTrace[input.gpsTrace.length - 1];
    if (!firstPoint || !lastPoint) throw new ForbiddenError("GPS trace is too short");
    const durationSeconds = Math.max(1, Math.round((new Date(lastPoint.timestamp).getTime() - new Date(firstPoint.timestamp).getTime()) / 1000));
    const averagePace = calculateAveragePaceSecondsPerKm(validation.distanceMeters, durationSeconds);

    let finishedRun;
    try {
      finishedRun = await this.runs.finish({
        id: run.id,
        endedAt,
        distanceMeters: Math.round(validation.distanceMeters),
        durationSeconds,
        averagePace,
        gpsTrace: input.gpsTrace,
        locationSource: requestedSimulated ? "SIMULATED" : "REAL",
        isDevSimulated: requestedSimulated,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "RUN_ALREADY_FINISHED") {
        throw new ForbiddenError("Run is already finished");
      }
      throw error;
    }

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

    const conquestSummary = await this.territoryGameplay.finishRun({
      userId: user.id,
      teamId: user.teamId,
      cityId: city.id,
      runId: run.id,
      trace: input.gpsTrace,
    });
    conquestSummary.averagePace = finishedRun.averagePace;
    conquestSummary.durationSeconds = finishedRun.durationSeconds;
    conquestSummary.distanceMeters = finishedRun.distanceMeters;

    return { run: finishedRun, conquests, conquestSummary };
  }
}
