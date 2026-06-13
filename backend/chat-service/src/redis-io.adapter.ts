import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { Logger } from '@nestjs/common';

export class RedisIoAdapter extends IoAdapter {
  private readonly logger = new Logger(RedisIoAdapter.name);
  private adapterConstructor: ReturnType<typeof createAdapter> | null = null;

  async connectToRedis(): Promise<void> {
    let pubClient: ReturnType<typeof createClient> | null = null;
    let subClient: ReturnType<typeof createClient> | null = null;
    try {
      const url = process.env.REDIS_URL || 'redis://localhost:6379';
      let initialConnection = true;
      const reconnectStrategy = (retries: number) => {
        if (initialConnection && retries > 1) {
          return new Error('Redis initial connection failed');
        }
        return Math.min(retries * 500, 2000);
      };

      pubClient = createClient({
        url,
        socket: { reconnectStrategy }
      });
      subClient = createClient({
        url,
        socket: { reconnectStrategy }
      });

      let connected = false;
      pubClient.on('error', (err) => {
        if (connected) this.logger.error('Redis Pub Client Error', err);
      });
      subClient.on('error', (err) => {
        if (connected) this.logger.error('Redis Sub Client Error', err);
      });

      await Promise.all([pubClient.connect(), subClient.connect()]);

      connected = true;
      initialConnection = false;
      this.adapterConstructor = createAdapter(pubClient, subClient);
      this.logger.log('Successfully connected to Redis pub/sub for WebSocket clustering.');
    } catch (err) {
      this.logger.warn(`Failed to connect to Redis: ${err.message}. Falling back to local in-memory adapter.`);
      if (pubClient) {
        await pubClient.disconnect().catch(() => {});
      }
      if (subClient) {
        await subClient.disconnect().catch(() => {});
      }
    }
  }

  createIOServer(port: number, options?: ServerOptions): any {
    const server = super.createIOServer(port, options);
    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }
}
