import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { CityRepositoryPort, TerritoryRepositoryPort, TrailRepositoryPort } from "../../application/ports/repositories";
import { PrismaService } from "../database/prisma/prisma.service";
import { toCityDto, toTerritoryDto, toTerritoryEntity, toTrailDto, toTrailEntity } from "./mappers";

@Injectable()
export class PrismaCityRepository implements CityRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const cities = await this.prisma.city.findMany({ orderBy: [{ country: "asc" }, { name: "asc" }] });
    return cities.map(toCityDto);
  }

  async findById(id: string) {
    const city = await this.prisma.city.findUnique({ where: { id } });
    return city ? toCityDto(city) : null;
  }
}

@Injectable()
export class PrismaTrailRepository implements TrailRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async list(cityId?: string) {
    const args: Prisma.TrailFindManyArgs = { orderBy: { name: "asc" } };
    if (cityId) args.where = { cityId };
    const trails = await this.prisma.trail.findMany(args);
    return trails.map(toTrailDto);
  }

  async findById(id: string) {
    const trail = await this.prisma.trail.findUnique({ where: { id } });
    return trail ? toTrailDto(trail) : null;
  }

  async findEntitiesByCity(cityId: string) {
    const trails = await this.prisma.trail.findMany({ where: { cityId } });
    return trails.map(toTrailEntity);
  }
}

@Injectable()
export class PrismaTerritoryRepository implements TerritoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async list(cityId?: string) {
    const args: Prisma.TerritoryFindManyArgs = { orderBy: { name: "asc" } };
    if (cityId) args.where = { cityId };
    const territories = await this.prisma.territory.findMany(args);
    return territories.map(toTerritoryDto);
  }

  async findById(id: string) {
    const territory = await this.prisma.territory.findUnique({ where: { id } });
    return territory ? toTerritoryDto(territory) : null;
  }

  async findEntitiesByCity(cityId: string) {
    const territories = await this.prisma.territory.findMany({ where: { cityId } });
    return territories.map(toTerritoryEntity);
  }

  async setControlledByTeam(territoryId: string, teamId: string) {
    await this.prisma.territory.update({ where: { id: territoryId }, data: { controlledByTeamId: teamId } });
  }
}
