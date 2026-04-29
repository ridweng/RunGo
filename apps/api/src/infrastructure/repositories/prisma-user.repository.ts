import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { toAuthUser } from "../../domain/entities/user.entity";
import type { CreateUserInput, UserRepositoryPort, UserSearchInput } from "../../application/ports/repositories";
import { PrismaService } from "../database/prisma/prisma.service";
import { toAdminUserDto, toUserEntity } from "./mappers";

@Injectable()
export class PrismaUserRepository implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateUserInput) {
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        username: input.username,
        passwordHash: input.passwordHash,
        country: input.country,
        city: input.city,
        languagePreference: input.languagePreference ?? null,
        teamId: input.teamId ?? null,
        canUseDevGpsSimulator: input.canUseDevGpsSimulator ?? false,
        emailVerified: input.emailVerified ?? false,
        emailVerificationTokenHash: input.emailVerificationTokenHash ?? null,
        emailVerificationTokenExpiresAt: input.emailVerificationTokenExpiresAt ?? null,
      },
    });
    return toUserEntity(user);
  }

  async findByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    return user ? toUserEntity(user) : null;
  }

  async findByEmailVerificationTokenHash(tokenHash: string) {
    const user = await this.prisma.user.findFirst({ where: { emailVerificationTokenHash: tokenHash } });
    return user ? toUserEntity(user) : null;
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? toUserEntity(user) : null;
  }

  async updateLastLogin(id: string) {
    await this.prisma.user.update({ where: { id }, data: { lastLoginAt: new Date() } });
  }

  async setEmailVerificationToken(id: string, tokenHash: string, expiresAt: Date) {
    await this.prisma.user.update({
      where: { id },
      data: {
        emailVerificationTokenHash: tokenHash,
        emailVerificationTokenExpiresAt: expiresAt,
      },
    });
  }

  async markEmailVerified(id: string) {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        emailVerified: true,
        emailVerifiedAt: new Date(),
        emailVerificationTokenHash: null,
        emailVerificationTokenExpiresAt: null,
      },
    });
    return toUserEntity(user);
  }

  async attachPendingInvites(email: string, userId: string) {
    await this.prisma.teamInvite.updateMany({
      where: { invitedEmail: email, invitedUserId: null, status: "PENDING" },
      data: { invitedUserId: userId },
    });
  }

  async updateProfile(id: string, input: Parameters<UserRepositoryPort["updateProfile"]>[1]) {
    const data: Prisma.UserUncheckedUpdateInput = {};
    if (input.username !== undefined) data.username = input.username;
    if (input.country !== undefined) data.country = input.country;
    if (input.city !== undefined) data.city = input.city;
    if (input.languagePreference !== undefined) data.languagePreference = input.languagePreference;
    if (input.teamId !== undefined) data.teamId = input.teamId;

    const user = await this.prisma.user.update({
      where: { id },
      data,
    });
    return toAuthUser(toUserEntity(user));
  }

  async search(input: UserSearchInput) {
    const where: Prisma.UserWhereInput = {
      ...(input.role ? { role: input.role } : {}),
      ...(input.city ? { city: { contains: input.city, mode: "insensitive" } } : {}),
      ...(input.country ? { country: { contains: input.country, mode: "insensitive" } } : {}),
      ...(input.query
        ? {
            OR: [
              { email: { contains: input.query, mode: "insensitive" } },
              { username: { contains: input.query, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, users] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
      }),
    ]);

    return {
      data: users.map(toAdminUserDto),
      page: input.page,
      pageSize: input.pageSize,
      total,
    };
  }
}
