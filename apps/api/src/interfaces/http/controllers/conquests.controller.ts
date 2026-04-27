import { Controller, Get, Inject, Param, Req, UseGuards } from "@nestjs/common";
import { CONQUEST_REPOSITORY } from "../../../application/ports/tokens";
import type { ConquestRepositoryPort } from "../../../application/ports/repositories";
import type { RequestWithUser } from "../../../common/request-user";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";

@UseGuards(JwtAuthGuard)
@Controller()
export class ConquestsController {
  constructor(@Inject(CONQUEST_REPOSITORY) private readonly conquests: ConquestRepositoryPort) {}

  @Get("conquests/me")
  me(@Req() request: RequestWithUser) {
    return this.conquests.listForUser(request.user.id);
  }

  @Get("teams/:teamId/conquests")
  team(@Param("teamId") teamId: string) {
    return this.conquests.listForTeam(teamId);
  }

  @Get("territories/:id/conquests")
  territory(@Param("id") territoryId: string) {
    return this.conquests.listForTerritory(territoryId);
  }
}
