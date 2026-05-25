import { Module } from '@nestjs/common';
import { DeliveryProcessor } from './delivery.processor';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [WebsocketModule],
  providers: [DeliveryProcessor],
})
export class WorkerModule {}
