import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { createClient } from 'redis';

@Injectable()
export class RedisCacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheService.name);
  private client: ReturnType<typeof createClient> | null = null;
  private readonly memoryCache = new Map<string, string>();
  private readonly memoryExpiries = new Map<string, number>();

  async onModuleInit() {
    try {
      const url = process.env.REDIS_URL || 'redis://localhost:6379';
      let initialConnection = true;
      const reconnectStrategy = (retries: number) => {
        if (initialConnection && retries > 1) {
          return new Error('Redis initial connection failed');
        }
        return Math.min(retries * 500, 2000);
      };

      this.client = createClient({
        url,
        socket: { reconnectStrategy }
      });
      this.client.on('error', (err) => {
        if (this.client) {
          this.logger.error('Redis Cache Client Error', err);
        }
      });
      await this.client.connect();
      initialConnection = false;
      this.logger.log('Connected to Redis for tracking location cache.');
    } catch (err) {
      this.logger.warn(`Failed to connect to Redis cache: ${err.message}. Falling back to in-memory cache.`);
      const c = this.client;
      this.client = null;
      if (c) {
        await c.disconnect().catch(() => {});
      }
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.disconnect();
    }
  }

  async get(key: string): Promise<string | null> {
    if (this.client) {
      try {
        return await this.client.get(key);
      } catch (err) {
        this.logger.error(`Failed to get key ${key} from Redis: ${err.message}`);
      }
    }

    // In-memory fallback
    const now = Date.now();
    const expiry = this.memoryExpiries.get(key);
    if (expiry && expiry < now) {
      this.memoryCache.delete(key);
      this.memoryExpiries.delete(key);
      return null;
    }
    return this.memoryCache.get(key) || null;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (this.client) {
      try {
        if (ttlSeconds) {
          await this.client.set(key, value, { EX: ttlSeconds });
        } else {
          await this.client.set(key, value);
        }
        return;
      } catch (err) {
        this.logger.error(`Failed to set key ${key} in Redis: ${err.message}`);
      }
    }

    // In-memory fallback
    this.memoryCache.set(key, value);
    if (ttlSeconds) {
      this.memoryExpiries.set(key, Date.now() + ttlSeconds * 1000);
    } else {
      this.memoryExpiries.delete(key);
    }
  }

  async del(key: string): Promise<void> {
    if (this.client) {
      try {
        await this.client.del(key);
        return;
      } catch (err) {
        this.logger.error(`Failed to delete key ${key} from Redis: ${err.message}`);
      }
    }

    // In-memory fallback
    this.memoryCache.delete(key);
    this.memoryExpiries.delete(key);
  }
}
