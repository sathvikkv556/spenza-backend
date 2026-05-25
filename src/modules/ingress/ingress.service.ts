import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../database/prisma.service';
import { Status } from '@prisma/client';

@Injectable()
export class IngressService {
  private readonly logger = new Logger(IngressService.name);

  constructor(
    private prisma: PrismaService,
    @InjectQueue('delivery-queue') private deliveryQueue: Queue,
  ) {}

  async processEvent(topic: string, payload: any, headers: any) {
    this.logger.log(`Received event for topic: ${topic}`);

    const subscriptions = await this.prisma.subscription.findMany({
      where: {
        topic,
        status: Status.ACTIVE,
      },
    });

    this.logger.log(`Found ${subscriptions.length} active subscriptions for topic: ${topic}`);

    const eventCreationPromises = subscriptions.map(async (sub) => {
      const event = await this.prisma.webhookEvent.create({
        data: {
          subscriptionId: sub.id,
          payload,
          headers: JSON.parse(JSON.stringify(headers)),
        },
      });

      await this.deliveryQueue.add(
        'deliver',
        {
          eventId: event.id,
          subscriptionId: sub.id,
          targetUrl: sub.targetUrl,
          secret: sub.secret,
          payload,
        },
        {
          attempts: 5,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );

      return event;
    });

    const createdEvents = await Promise.all(eventCreationPromises);

    return {
      message: 'Events accepted and queued',
      eventCount: createdEvents.length,
    };
  }
}
