import { Body, Controller, Get, Inject, NotFoundException, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { calculateAveragePaceSecondsPerKm } from "@rungo/shared";
import { Throttle } from "@nestjs/throttler";
import { HealthMetadataDto, ImportHealthWorkoutDto } from "../../../application/dto/health/health.dto";
import { FinishRunDto, StartRunDto } from "../../../application/dto/run.dto";
import { RUN_REPOSITORY } from "../../../application/ports/tokens";
import type { RunRepositoryPort } from "../../../application/ports/repositories";
import { FinishRunUseCase, StartRunUseCase } from "../../../application/use-cases/run.use-cases";
import type { RequestWithUser } from "../../../common/request-user";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";

@UseGuards(JwtAuthGuard)
@Controller("runs")
export class RunsController {
  constructor(
    private readonly startRun: StartRunUseCase,
    private readonly finishRun: FinishRunUseCase,
    @Inject(RUN_REPOSITORY) private readonly runs: RunRepositoryPort,
  ) {}

  @Post("start")
  start(@Req() request: RequestWithUser, @Body() body: StartRunDto) {
    return this.startRun.execute({ userId: request.user.id, cityId: body.cityId });
  }

  @Post(":id/finish")
  finish(@Req() request: RequestWithUser, @Param("id") runId: string, @Body() body: FinishRunDto) {
    const input: Parameters<FinishRunUseCase["execute"]>[0] = {
      userId: request.user.id,
      runId,
      gpsTrace: body.gpsTrace,
      ...(body.locationSource !== undefined ? { locationSource: body.locationSource } : {}),
      ...(body.isDevSimulated !== undefined ? { isDevSimulated: body.isDevSimulated } : {}),
    };
    return this.finishRun.execute(input);
  }

  @Post("import-health-workout")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  importHealthWorkout(@Req() request: RequestWithUser, @Body() body: ImportHealthWorkoutDto) {
    const averagePace = body.averagePace || calculateAveragePaceSecondsPerKm(body.distanceMeters, body.durationSeconds);
    const input: Parameters<RunRepositoryPort["importHealthWorkout"]>[0] = {
      userId: request.user.id,
      cityId: body.cityId,
      startedAt: new Date(body.startTime),
      endedAt: new Date(body.endTime),
      distanceMeters: body.distanceMeters,
      durationSeconds: body.durationSeconds,
      averagePace,
      gpsTrace: body.gpsTrace ?? [],
      externalProvider: body.provider,
      externalWorkoutId: body.externalWorkoutId,
      importedFromHealthAt: new Date(),
    };
    if (body.heartRateAvg !== undefined) input.heartRateAvg = body.heartRateAvg;
    if (body.heartRateMax !== undefined) input.heartRateMax = body.heartRateMax;
    if (body.caloriesBurned !== undefined) input.caloriesBurned = body.caloriesBurned;
    if (body.steps !== undefined) input.steps = body.steps;
    if (body.sourceDevice !== undefined) input.sourceDevice = body.sourceDevice;
    return this.runs.importHealthWorkout(input);
  }

  @Get("me")
  myRuns(@Req() request: RequestWithUser) {
    return this.runs.listForUser(request.user.id);
  }

  @Get(":id")
  async byId(@Req() request: RequestWithUser, @Param("id") id: string) {
    const run = await this.runs.findById(id);
    if (!run) throw new NotFoundException("Run not found");
    if (run.userId !== request.user.id && request.user.role !== "ADMIN") throw new NotFoundException("Run not found");
    return run;
  }

  @Patch(":id/health-metadata")
  updateHealthMetadata(@Req() request: RequestWithUser, @Param("id") id: string, @Body() body: HealthMetadataDto) {
    const input: Parameters<RunRepositoryPort["updateHealthMetadata"]>[2] = {};
    if (body.externalProvider !== undefined) input.externalProvider = body.externalProvider;
    if (body.externalWorkoutId !== undefined) input.externalWorkoutId = body.externalWorkoutId;
    if (body.externalSyncStatus !== undefined) input.externalSyncStatus = body.externalSyncStatus;
    if (body.syncedToHealthAt) input.syncedToHealthAt = new Date(body.syncedToHealthAt);
    if (body.importedFromHealthAt) input.importedFromHealthAt = new Date(body.importedFromHealthAt);
    if (body.heartRateAvg !== undefined) input.heartRateAvg = body.heartRateAvg;
    if (body.heartRateMax !== undefined) input.heartRateMax = body.heartRateMax;
    if (body.caloriesBurned !== undefined) input.caloriesBurned = body.caloriesBurned;
    if (body.steps !== undefined) input.steps = body.steps;
    if (body.sourceDevice !== undefined) input.sourceDevice = body.sourceDevice;
    return this.runs.updateHealthMetadata(id, request.user.id, input);
  }
}
