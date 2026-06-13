import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { createClient } from 'redis';
import { EventEmitter } from 'events';

@Injectable()
export class RedisEventBusService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisEventBusService.name);
  private pubClient: ReturnType<typeof createClient> | null = null;
  private subClient: ReturnType<typeof createClient> | null = null;
  private readonly localEmitter = new EventEmitter();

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

      this.pubClient = createClient({
        url,
        socket: { reconnectStrategy }
      });
      this.subClient = createClient({
        url,
        socket: { reconnectStrategy }
      });

      this.pubClient.on('error', (err) => {
        if (this.pubClient) {
          this.logger.error('Redis Pub Client Error', err);
        }
      });
      this.subClient.on('error', (err) => {
        if (this.subClient) {
          this.logger.error('Redis Sub Client Error', err);
        }
      });

      await Promise.all([this.pubClient.connect(), this.subClient.connect()]);
      initialConnection = false;
      this.logger.log('Redis Event Bus connected successfully.');
    } catch (err) {
      this.logger.warn(`Failed to connect Redis Event Bus: ${err.message}. Falling back to local in-memory emitter.`);
      const pub = this.pubClient;
      const sub = this.subClient;
      this.pubClient = null;
      this.subClient = null;
      if (pub) {
        await pub.disconnect().catch(() => {});
      }
      if (sub) {
        await sub.disconnect().catch(() => {});
      }
    }
  }

  async onModuleDestroy() {
    if (this.pubClient) {
      await this.pubClient.disconnect();
    }
    if (this.subClient) {
      await this.subClient.disconnect();
    }
  }

  async publish(channel: string, message: any): Promise<void> {
    const payload = JSON.stringify(message);
    if (this.pubClient) {
      try {
        await this.pubClient.publish(channel, payload);
        return;
      } catch (err) {
        this.logger.error(`Failed to publish to channel ${channel}: ${err.message}`);
      }
    }
    // Local fallback
    this.localEmitter.emit(channel, payload);
  }

  async subscribe(channel: string, callback: (message: any) => void): Promise<void> {
    if (this.subClient) {
      try {
        await this.subClient.subscribe(channel, (message) => {
          try {
            callback(JSON.parse(message));
          } catch (err) {
            this.logger.error(`Error parsing message on channel ${channel}: ${err.message}`);
          }
        });
        return;
      } catch (err) {
        this.logger.error(`Failed to subscribe to channel ${channel}: ${err.message}`);
      }
    }
    // Local fallback
    this.localEmitter.on(channel, (message) => {
      try {
        callback(JSON.parse(message));
      } catch (err) {
        this.logger.error(`Error parsing local fallback message on channel ${channel}: ${err.message}`);
      }
    });
  }
}
