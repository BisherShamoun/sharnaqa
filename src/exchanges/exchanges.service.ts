import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prismaService.js';
import { CreateExchangeDto } from './dto/create-exchange.dto.js';

@Injectable()
export class ExchangesService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Create a new size exchange request
  async create(userId: number, dto: CreateExchangeDto) {
    // Check subscription ownership
    const subscription =
      await this.prisma.subscription.findFirst({
        where: {
          id: dto.subscriptionId,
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

    if (subscription.status !== 'ACTIVE') {
      throw new BadRequestException(
        'Subscription is not active',
      );
    }

    // Check old box belongs to the subscription
    const oldBox =
      await this.prisma.clothingBox.findFirst({
        where: {
          id: dto.oldBoxId,
          subscriptionId: dto.subscriptionId,
        },
        select: {
          id: true,
          status: true,
        },
      });

    if (!oldBox) {
      throw new NotFoundException(
        'Box not found',
      );
    }

    // The box must be delivered before requesting a size exchange
    if (oldBox.status !== 'DELIVERED') {
      throw new BadRequestException(
        'Only delivered boxes can be exchanged',
      );
    }

    // Prevent multiple pending exchanges for the same box
    const existingExchange =
      await this.prisma.sizeExchange.findFirst({
        where: {
          oldBoxId: dto.oldBoxId,
          status: 'PENDING',
        },
        select: {
          id: true,
        },
      });

    if (existingExchange) {
      throw new BadRequestException(
        'There is already a pending exchange request for this box',
      );
    }

    return this.prisma.sizeExchange.create({
      data: {
        subscriptionId: dto.subscriptionId,
        oldBoxId: dto.oldBoxId,
        reason: dto.reason,
      },
    });
  }

  // Get all exchange requests belonging to the parent
  async findAll(userId: number) {
    return this.prisma.sizeExchange.findMany({
      where: {
        subscription: {
          is: {
            userId,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Get a specific exchange request
  async findOne(userId: number, exchangeId: number) {
    const exchange =
      await this.prisma.sizeExchange.findFirst({
        where: {
          id: exchangeId,
          subscription: {
            is: {
              userId,
            },
          },
        },
        include: {
          oldBox: {
            select: {
              id: true,
              status: true,
            },
          },
          newBox: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      });

    if (!exchange) {
      throw new NotFoundException(
        'Exchange request not found',
      );
    }

    return exchange;
  }

  // Cancel an exchange request before processing
  async cancel(userId: number, exchangeId: number) {
    const exchange =
      await this.prisma.sizeExchange.findFirst({
        where: {
          id: exchangeId,
          subscription: {
            is: {
              userId,
            },
          },
        },
        select: {
          id: true,
          status: true,
        },
      });

    if (!exchange) {
      throw new NotFoundException(
        'Exchange request not found',
      );
    }

    if (exchange.status !== 'PENDING') {
      throw new BadRequestException(
        'Only pending exchange requests can be cancelled',
      );
    }

    return this.prisma.sizeExchange.update({
      where: {
        id: exchangeId,
      },
      data: {
        status: 'REJECTED',
      },
    });
  }
}