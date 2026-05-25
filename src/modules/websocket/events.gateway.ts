import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-subscription')
  handleJoinSubscription(client: Socket, subscriptionId: string) {
    client.join(`subscription:${subscriptionId}`);
    this.logger.log(`Client ${client.id} joined subscription: ${subscriptionId}`);
    return { event: 'joined', data: subscriptionId };
  }

  @SubscribeMessage('leave-subscription')
  handleLeaveSubscription(client: Socket, subscriptionId: string) {
    client.leave(`subscription:${subscriptionId}`);
    this.logger.log(`Client ${client.id} left subscription: ${subscriptionId}`);
    return { event: 'left', data: subscriptionId };
  }

  broadcastLog(subscriptionId: string, log: any) {
    this.server.to(`subscription:${subscriptionId}`).emit('delivery-log', log);
  }
}
