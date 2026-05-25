import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateSubscriptionDto, UpdateSubscriptionDto } from './dto/subscription.dto';

@Injectable()
export class SubscriptionsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createDto: CreateSubscriptionDto) {
    return this.prisma.subscription.create({
      data: {
        ...createDto,
        userId,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.subscription.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, id: string) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { id, userId },
      include: {
        events: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { attempts: true },
        },
      },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    return subscription;
  }

  async update(userId: string, id: string, updateDto: UpdateSubscriptionDto) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { id, userId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    return this.prisma.subscription.update({
      where: { id },
      data: updateDto,
    });
  }

  async remove(userId: string, id: string) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { id, userId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    return this.prisma.subscription.delete({
      where: { id },
    });
  }

  async getEvents(userId: string, subscriptionId: string) {
    return this.prisma.webhookEvent.findMany({
      where: {
        subscriptionId,
        subscription: { userId },
      },
      include: { attempts: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
