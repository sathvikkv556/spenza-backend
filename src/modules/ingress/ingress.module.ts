import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { IngressController } from './ingress.controller';
import { IngressService } from './ingress.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'delivery-queue',
    }),
  ],
  controllers: [IngressController],
  providers: [IngressService],
})
export class IngressModule {}
