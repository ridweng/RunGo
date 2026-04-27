import { Body, Controller, Get, Inject, NotFoundException, Param, Post, Req, UseGuards } from "@nestjs/common";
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
    return this.finishRun.execute({ userId: request.user.id, runId, gpsTrace: body.gpsTrace });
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
}
