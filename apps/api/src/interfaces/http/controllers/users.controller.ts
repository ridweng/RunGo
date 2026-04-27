import { Body, Controller, Get, Inject, NotFoundException, Param, Patch, Query, Req, UseGuards } from "@nestjs/common";
import { UpdateMeDto } from "../../../application/dto/user.dto";
import { UserSearchDto } from "../../../application/dto/pagination.dto";
import { METRICS_REPOSITORY, USER_REPOSITORY } from "../../../application/ports/tokens";
import type { MetricsRepositoryPort, UserRepositoryPort } from "../../../application/ports/repositories";
import type { RequestWithUser } from "../../../common/request-user";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { AdminGuard } from "../guards/admin.guard";
import { toAuthUser } from "../../../domain/entities/user.entity";

@UseGuards(JwtAuthGuard)
@Controller("users")
export class UsersController {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(METRICS_REPOSITORY) private readonly metrics: MetricsRepositoryPort,
  ) {}

  @Get("me")
  async me(@Req() request: RequestWithUser) {
    const user = await this.users.findById(request.user.id);
    if (!user) throw new NotFoundException("User not found");
    return toAuthUser(user);
  }

  @Patch("me")
  async updateMe(@Req() request: RequestWithUser, @Body() body: UpdateMeDto) {
    const user = await this.users.updateProfile(request.user.id, body);
    await this.metrics.record({ type: "PROFILE_UPDATED", userId: request.user.id, country: user.country, city: user.city });
    return user;
  }

  @UseGuards(AdminGuard)
  @Get()
  search(@Query() query: UserSearchDto) {
    return this.users.search({
      query: query.query,
      city: query.city,
      country: query.country,
      role: query.role,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  @UseGuards(AdminGuard)
  @Get(":id")
  async byId(@Param("id") id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException("User not found");
    return {
      ...toAuthUser(user),
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    };
  }
}
