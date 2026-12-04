import {BadRequestException,ForbiddenException,Injectable,NotFoundException,} from '@nestjs/common';
import { PrismaService } from '../prisma/prismaService.js';
import type { CreateSubscriptionDto } from './dto/create-subscription.dto.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import type { Cache } from 'cache-manager';
import { SubscriptionsQueryDto } from './dto/subscriptions-query.dto.js';
import { Prisma } from '../generated/prisma/client.js';
@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER)
  private readonly cacheManager: Cache,
  ) {}

  async getPlans() {
  const cacheKey = 'subscription-plans';

  const cachedPlans = await this.cacheManager.get(cacheKey);

  if (cachedPlans !== undefined && cachedPlans !== null) 
    {  return cachedPlans; }

  const plans = await this.prisma.subscriptionPlan.findMany({
    where: {
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      monthlyPrice: true,
      itemsCount: true,
    },
    orderBy: {
      id: 'asc',
    },
  });

  await this.cacheManager.set(cacheKey, plans, 300_000);

  return plans;
}

  async create(
    userId: number,
    dto: CreateSubscriptionDto,
  ) {
    const child = await this.prisma.child.findFirst({
      where: {
        id: dto.childId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!child) {
      throw new ForbiddenException(
        'You can only subscribe for your own child',
      );
    }

    const plan =
      await this.prisma.subscriptionPlan.findFirst({
        where: {
          id: dto.planId,
          isActive: true,
        },
        select: {
          id: true,
        },
      });

    if (!plan) {
      throw new NotFoundException(
        'Subscription plan not found or inactive',
      );
    }

    const startDate = new Date();
    const endDate = new Date(startDate);

    endDate.setMonth(endDate.getMonth() + 1);

    return this.prisma.subscription.create({
      data: {
        userId,
        childId: dto.childId,
        planId: dto.planId,
        status: 'ACTIVE',
        startDate,
        endDate,
      },
      select: {
        id: true,
        childId: true,
        planId: true,
        status: true,
        startDate: true,
        endDate: true,
        createdAt: true,
        plan: {
          select: {
            id: true,
            name: true,
            monthlyPrice: true,
            itemsCount: true,
          },
        },
      },
    });
  }

  async findAll(userId: number, dto: SubscriptionsQueryDto) {
  const page = dto.page ?? 1;
  const limit = dto.limit ?? 10;

  const where: Prisma.SubscriptionWhereInput = {
    userId,
    ...(dto.status && {
      status: dto.status,
    }),
    ...(dto.childId && {
      childId: dto.childId,
    }),
  };

  const [subscriptions, total] = await this.prisma.$transaction([
    this.prisma.subscription.findMany({
      where,
      select: {
        id: true,
        childId: true,
        planId: true,
        status: true,
        startDate: true,
        endDate: true,
        createdAt: true,
        updatedAt: true,
        child: {
          select: {
            id: true,
            name: true,
          },
        },
        plan: {
          select: {
            id: true,
            name: true,
            monthlyPrice: true,
            itemsCount: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    }),

    this.prisma.subscription.count({
      where,
    }),
  ]);

  return {
    data: subscriptions,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

  async findOne(
    userId: number,
    subscriptionId: number,
  ) {
    const subscription =
      await this.prisma.subscription.findFirst({
        where: {
          id: subscriptionId,
          userId,
        },
        select: {
          id: true,
          childId: true,
          planId: true,
          status: true,
          startDate: true,
          endDate: true,
          createdAt: true,
          updatedAt: true,
          child: {
            select: {
              id: true,
              name: true,
              birthDate: true,
              height: true,
              stylePrefs: true,
            },
          },
          plan: {
            select: {
              id: true,
              name: true,
              monthlyPrice: true,
              itemsCount: true,
            },
          },
        },
      });

    if (!subscription) {
      throw new NotFoundException(
        'Subscription not found',
      );
    }

    return subscription;
  }

  async pause(
    userId: number,
    subscriptionId: number,
  ) {
    const subscription =
      await this.findSubscription(
        userId,
        subscriptionId,
      );

    if (subscription.status !== 'ACTIVE') {
      throw new BadRequestException(
        'Only active subscriptions can be paused',
      );
    }

    return this.prisma.subscription.update({
      where: {
        id: subscriptionId,
      },
      data: {
        status: 'PAUSED',
      },
      select: {
        id: true,
        status: true,
        startDate: true,
        endDate: true,
        updatedAt: true,
      },
    });
  }

  async resume(
    userId: number,
    subscriptionId: number,
  ) {
    const subscription =
      await this.findSubscription(
        userId,
        subscriptionId,
      );

    if (subscription.status !== 'PAUSED') {
      throw new BadRequestException(
        'Only paused subscriptions can be resumed',
      );
    }

    return this.prisma.subscription.update({
      where: {
        id: subscriptionId,
      },
      data: {
        status: 'ACTIVE',
      },
      select: {
        id: true,
        status: true,
        startDate: true,
        endDate: true,
        updatedAt: true,
      },
    });
  }

  async cancel(
    userId: number,
    subscriptionId: number,
  ) {
    const subscription =
      await this.findSubscription(
        userId,
        subscriptionId,
      );

    if (
      subscription.status === 'CANCELLED'
    ) {
      throw new BadRequestException(
        'Subscription is already cancelled',
      );
    }

    if (
      subscription.status === 'EXPIRED'
    ) {
      throw new BadRequestException(
        'Expired subscriptions cannot be cancelled',
      );
    }

    return this.prisma.subscription.update({
      where: {
        id: subscriptionId,
      },
      data: {
        status: 'CANCELLED',
      },
      select: {
        id: true,
        status: true,
        startDate: true,
        endDate: true,
        updatedAt: true,
      },
    });
  }

  private async findSubscription(
    userId: number,
    subscriptionId: number,
  ) {
    const subscription =
      await this.prisma.subscription.findFirst({
        where: {
          id: subscriptionId,
          userId,
        },
        select: {
          id: true,
          status: true,
        },
      });

    if (!subscription) {
      throw new NotFoundException(
        'Subscription not found',
      );
    }

    return subscription;
  }
}