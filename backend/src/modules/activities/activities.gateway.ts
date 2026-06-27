import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { ActivitiesService } from './activities.service.js';
import { CreateActivityDto, BatchCreateActivityDto } from './dto/index.js';

interface JWTPayload {
  sub: string;
  email: string;
  name?: string;
}

interface AuthenticatedSocket extends Socket {
  data: {
    user?: JWTPayload;
  };
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ActivitiesGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ActivitiesGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly activitiesService: ActivitiesService,
  ) {}

  async handleConnection(client: Socket) {
    const authSocket = client as AuthenticatedSocket;
    try {
      let token = authSocket.handshake.auth?.token;

      if (!token) {
        const authHeader = authSocket.handshake.headers['authorization'];
        if (authHeader && authHeader.startsWith('Bearer ')) {
          token = authHeader.slice(7);
        }
      }

      if (!token) {
        token = authSocket.handshake.query['token'] as string;
      }

      if (!token) {
        this.logger.warn(
          `Connection rejected: No token provided. Client ID: ${authSocket.id}`,
        );
        authSocket.disconnect();
        return;
      }

      const secret = this.configService.get<string>('JWT_SECRET');
      const payload = await this.jwtService.verifyAsync<JWTPayload>(token, {
        secret,
      });

      authSocket.data.user = payload;
      const userId = payload.sub;

      await authSocket.join(`user:${userId}`);
      this.logger.log(
        `Client authenticated and joined room user:${userId}. Client ID: ${authSocket.id}`,
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(
        `Connection rejected: Invalid token. Client ID: ${authSocket.id}. Error: ${msg}`,
      );
      authSocket.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected. Client ID: ${client.id}`);
  }

  @SubscribeMessage('activity:log')
  async handleActivityLog(client: Socket, payload: CreateActivityDto) {
    const authSocket = client as AuthenticatedSocket;
    const userId = authSocket.data.user?.sub;
    if (!userId) {
      authSocket.emit('error', { message: 'Unauthorized' });
      return;
    }

    try {
      const result = await this.activitiesService.create(userId, payload);
      this.server.to(`user:${userId}`).emit('activity:added', result);
      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      authSocket.emit('error', { message: msg });
    }
  }

  @SubscribeMessage('activity:log_batch')
  async handleActivityLogBatch(
    client: Socket,
    payload: BatchCreateActivityDto,
  ) {
    const authSocket = client as AuthenticatedSocket;
    const userId = authSocket.data.user?.sub;
    if (!userId) {
      authSocket.emit('error', { message: 'Unauthorized' });
      return;
    }

    try {
      const result = await this.activitiesService.createBatch(userId, payload);
      this.server.to(`user:${userId}`).emit('activity:batch_added', result);
      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      authSocket.emit('error', { message: msg });
    }
  }
}
