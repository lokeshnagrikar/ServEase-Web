import { CanActivate, ExecutionContext, Injectable, Logger } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';

@Injectable()
export class WsJwtGuard implements CanActivate {
  private readonly logger = new Logger(WsJwtGuard.name);

  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const client: Socket = context.switchToWs().getClient<Socket>();
      const token = this.extractToken(client);
      
      if (!token) {
        throw new WsException('Unauthorized: Missing JWT token');
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_ACCESS_SECRET,
      });

      client.data.user = payload;
      return true;
    } catch (err) {
      this.logger.error('WebSocket JWT Verification Failed', err.message);
      throw new WsException(`Unauthorized: ${err.message}`);
    }
  }

  private extractToken(client: Socket): string | null {
    if (client.handshake?.auth?.token) {
      return client.handshake.auth.token.replace('Bearer ', '');
    }

    const authHeader = client.handshake?.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    return null;
  }
}
