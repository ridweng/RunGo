import { Injectable } from "@nestjs/common";
import type { RefreshTokenRepositoryPort } from "../../application/ports/repositories";
import { PrismaService } from "../database/prisma/prisma.service";

@Injectable()
export class PrismaRefreshTokenRepository implements RefreshTokenRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: Parameters<RefreshTokenRepositoryPort["create"]>[0]) {
    await this.prisma.refreshToken.create({ data: input });
  }

  async findActiveByHash(tokenHash: string) {
    const token = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!token || token.revokedAt || token.expiresAt <= new Date()) return null;
    return { id: token.id, userId: token.userId, expiresAt: token.expiresAt };
  }

  async revoke(id: string, replacedById?: string) {
    await this.prisma.refreshToken.update({
      where: { id },
      data: {
        revokedAt: new Date(),
        ...(replacedById ? { replacedById } : {}),
      },
    });
  }

  async revokeAllForUser(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
