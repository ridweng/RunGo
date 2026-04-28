import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { CaptureProgressDto, ConquestHistoryQueryDto, MapStateQueryDto, NearbyTerritoriesQueryDto } from "../../../application/dto/territory-gameplay.dto";
import { TerritoryGameplayService } from "../../../application/services/territory-gameplay.service";
import type { RequestWithUser } from "../../../common/request-user";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";

@UseGuards(JwtAuthGuard)
@Controller()
export class TerritoryGameplayController {
  constructor(private readonly gameplay: TerritoryGameplayService) {}

  @Get("map/state")
  mapState(@Req() request: RequestWithUser, @Query() query: MapStateQueryDto) {
    return this.gameplay.mapState({
      ...(query.cityId ? { cityId: query.cityId } : {}),
      ...(query.lat !== undefined ? { lat: query.lat } : {}),
      ...(query.lng !== undefined ? { lng: query.lng } : {}),
      radius: query.radius,
      userTeamId: request.user.teamId,
    });
  }

  @Get("territories/nearby")
  nearby(@Req() request: RequestWithUser, @Query() query: NearbyTerritoriesQueryDto) {
    return this.gameplay.nearby({
      lat: query.lat,
      lng: query.lng,
      radius: query.radius,
      userTeamId: request.user.teamId,
    });
  }

  @Post("territories/:id/capture-progress")
  captureProgress(@Param("id") id: string, @Body() body: CaptureProgressDto) {
    const required = body.requiredSeconds;
    const secondsInside = body.secondsInside;
    return { territoryId: id, secondsInside, requiredSeconds: required, progress: Math.min(1, secondsInside / required), state: secondsInside >= required ? "CAPTURING" : "NEUTRAL" };
  }

  @Get("teams/:teamId/territory-summary")
  teamSummary(@Param("teamId") teamId: string) {
    return this.gameplay.teamSummary(teamId);
  }

  @Get("leaderboards/city/:cityId")
  cityLeaderboard(@Param("cityId") cityId: string) {
    return this.gameplay.cityLeaderboard(cityId);
  }

  @Get("users/me/conquest-history")
  conquestHistory(@Req() request: RequestWithUser, @Query() query: ConquestHistoryQueryDto) {
    return this.gameplay.conquestHistory(request.user.id, query.limit);
  }
}
