import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import type { CachePort } from "../../application/ports/cache";

@Injectable()
export class RedisCacheAdapter implements CachePort, OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheAdapter.name);
  private readonly redis: Redis;
  private connected = false;

  constructor(config: ConfigService) {
    this.redis = new Redis(config.get<string>("REDIS_URL") ?? "redis://localhost:6379", {
      lazyConnect: true,
      maxRetriesPerRequest: 2,
    });
    this.redis.on("error", () => {
      this.connected = false;
    });
    this.redis.on("ready", () => {
      this.connected = true;
    });
  }

  async get<T>(key: string) {
    try {
      await this.ensureConnected();
      const value = await this.redis.get(key);
      return value ? (JSON.parse(value) as T) : null;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds = 60) {
    try {
      await this.ensureConnected();
      await this.redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
    } catch {
      this.logger.warn(`Redis set failed for key "${key}". Falling back to uncached flow.`);
    }
  }

  async del(key: string) {
    try {
      await this.ensureConnected();
      await this.redis.del(key);
    } catch {
      this.logger.warn(`Redis delete failed for key "${key}".`);
    }
  }

  async onModuleDestroy() {
    this.redis.disconnect();
  }

  private async ensureConnected() {
    if (this.connected) return;
    await this.redis.connect();
    this.connected = true;
  }
}
