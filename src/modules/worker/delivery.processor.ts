import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import axios from 'axios';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { EventStatus } from '@prisma/client';
import { EventsGateway } from '../websocket/events.gateway';

@Processor('delivery-queue')
export class DeliveryProcessor extends WorkerHost {
  private readonly logger = new Logger(DeliveryProcessor.name);

  constructor(
    private prisma: PrismaService,
    private eventsGateway: EventsGateway,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const { eventId, targetUrl, secret, payload } = job.data;
    const attemptNumber = job.attemptsMade + 1;

    this.logger.log(`Processing event ${eventId}, attempt ${attemptNumber}`);

    const signature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    try {
      const response = await axios.post(targetUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          'X-Spenza-Signature': signature,
          'X-Spenza-Event-Id': eventId,
          'X-Spenza-Attempt': attemptNumber,
        },
        timeout: 5000,
      });

      await this.prisma.webhookEvent.update({
        where: { id: eventId },
        data: { status: EventStatus.DELIVERED },
      });

      await this.prisma.deliveryAttempt.create({
        data: {
          eventId,
          responseStatus: response.status,
          responseBody: JSON.stringify(response.data).substring(0, 1000),
          attemptNumber,
        },
      });

      this.eventsGateway.broadcastLog(job.data.subscriptionId, {
        eventId,
        status: EventStatus.DELIVERED,
        attemptNumber,
        statusCode: response.status,
      });

      return response.data;
    } catch (error) {
      this.logger.error(`Delivery failed for event ${eventId}: ${error.message}`);

      const status = error.response?.status;
      const body = error.response?.data ? JSON.stringify(error.response.data).substring(0, 1000) : null;

      await this.prisma.deliveryAttempt.create({
        data: {
          eventId,
          responseStatus: status,
          responseBody: body,
          attemptNumber,
          error: error.message,
        },
      });

      if (attemptNumber >= job.opts.attempts) {
        await this.prisma.webhookEvent.update({
          where: { id: eventId },
          data: { status: EventStatus.FAILED },
        });
      } else {
        await this.prisma.webhookEvent.update({
          where: { id: eventId },
          data: { status: EventStatus.RETRYING },
        });
      }

      this.eventsGateway.broadcastLog(job.data.subscriptionId, {
        eventId,
        status: attemptNumber >= job.opts.attempts ? EventStatus.FAILED : EventStatus.RETRYING,
        attemptNumber,
        statusCode: status,
        error: error.message,
      });

      throw error; // Let BullMQ handle retry
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    this.logger.log(`Job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    this.logger.error(`Job ${job.id} failed: ${error.message}`);
  }
}
