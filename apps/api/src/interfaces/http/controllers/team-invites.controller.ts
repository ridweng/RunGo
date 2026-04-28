import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { CreateTeamInviteDto } from "../../../application/dto/team-invite.dto";
import { ListTeamInvitesUseCase, RespondTeamInviteUseCase, SendTeamInviteUseCase } from "../../../application/use-cases/team-invite.use-cases";
import type { RequestWithUser } from "../../../common/request-user";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";

@UseGuards(JwtAuthGuard)
@Controller("teams/invites")
export class TeamInvitesController {
  constructor(
    private readonly sendInvite: SendTeamInviteUseCase,
    private readonly listInvites: ListTeamInvitesUseCase,
    private readonly respondInvite: RespondTeamInviteUseCase,
  ) {}

  @Post()
  create(@Req() request: RequestWithUser, @Body() body: CreateTeamInviteDto) {
    return this.sendInvite.execute({ userId: request.user.id, email: body.email });
  }

  @Get("sent")
  sent(@Req() request: RequestWithUser) {
    return this.listInvites.sent(request.user.id);
  }

  @Get("received")
  received(@Req() request: RequestWithUser) {
    return this.listInvites.received(request.user.id);
  }

  @Post(":id/accept")
  accept(@Req() request: RequestWithUser, @Param("id") id: string) {
    return this.respondInvite.accept(request.user.id, id);
  }

  @Post(":id/decline")
  decline(@Req() request: RequestWithUser, @Param("id") id: string) {
    return this.respondInvite.decline(request.user.id, id);
  }
}
