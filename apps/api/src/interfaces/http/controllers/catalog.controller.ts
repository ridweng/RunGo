import { Controller, Get, Inject, NotFoundException, Param, Query } from "@nestjs/common";
import { CACHE_PORT, CITY_REPOSITORY, TEAM_REPOSITORY, TERRITORY_REPOSITORY, TRAIL_REPOSITORY } from "../../../application/ports/tokens";
import type { CachePort } from "../../../application/ports/cache";
import type { CityRepositoryPort, TeamRepositoryPort, TerritoryRepositoryPort, TrailRepositoryPort } from "../../../application/ports/repositories";

async function cached<T>(cache: CachePort, key: string, ttl: number, resolve: () => Promise<T>): Promise<T> {
  const hit = await cache.get<T>(key);
  if (hit) return hit;
  const value = await resolve();
  await cache.set(key, value, ttl);
  return value;
}

@Controller("cities")
export class CitiesController {
  constructor(
    @Inject(CITY_REPOSITORY) private readonly cities: CityRepositoryPort,
    @Inject(TRAIL_REPOSITORY) private readonly trails: TrailRepositoryPort,
    @Inject(TERRITORY_REPOSITORY) private readonly territories: TerritoryRepositoryPort,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  @Get()
  list() {
    return cached(this.cache, "cities:list", 300, () => this.cities.list());
  }

  @Get(":id")
  async byId(@Param("id") id: string) {
    const city = await this.cities.findById(id);
    if (!city) throw new NotFoundException("City not found");
    return city;
  }

  @Get(":cityId/trails")
  cityTrails(@Param("cityId") cityId: string) {
    return cached(this.cache, `city:${cityId}:trails`, 120, () => this.trails.list(cityId));
  }

  @Get(":cityId/territories")
  cityTerritories(@Param("cityId") cityId: string) {
    return cached(this.cache, `city:${cityId}:territories`, 120, () => this.territories.list(cityId));
  }
}

@Controller("trails")
export class TrailsController {
  constructor(
    @Inject(TRAIL_REPOSITORY) private readonly trails: TrailRepositoryPort,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  @Get()
  list(@Query("cityId") cityId?: string) {
    return cached(this.cache, `trails:list:${cityId ?? "all"}`, 120, () => this.trails.list(cityId));
  }

  @Get(":id")
  async byId(@Param("id") id: string) {
    const trail = await this.trails.findById(id);
    if (!trail) throw new NotFoundException("Trail not found");
    return trail;
  }
}

@Controller("territories")
export class TerritoriesController {
  constructor(
    @Inject(TERRITORY_REPOSITORY) private readonly territories: TerritoryRepositoryPort,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  @Get()
  list(@Query("cityId") cityId?: string) {
    return cached(this.cache, `territories:list:${cityId ?? "all"}`, 120, () => this.territories.list(cityId));
  }

  @Get(":id")
  async byId(@Param("id") id: string) {
    const territory = await this.territories.findById(id);
    if (!territory) throw new NotFoundException("Territory not found");
    return territory;
  }
}

@Controller("teams")
export class TeamsController {
  constructor(@Inject(TEAM_REPOSITORY) private readonly teams: TeamRepositoryPort) {}

  @Get()
  list() {
    return this.teams.list();
  }

  @Get("leaderboard")
  leaderboard() {
    return this.teams.leaderboard();
  }
}
