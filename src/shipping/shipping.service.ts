import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prismaService.js';
import { ShippingStatusDto } from './dto/shipping-status.dto.js';

@Injectable()
export class ShippingService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Get shipping/return status of a box
  async getBoxShippingStatus(
    userId: number,
    boxId: number,
  ): Promise<ShippingStatusDto> {
    const box =
      await this.prisma.clothingBox.findFirst({
        where: {
          id: boxId,
          subscription: {
            is: {
              userId,
            },
          },
        },
        select: {
          id: true,
          status: true,
          shippedAt: true,
          returnedAt: true,
          subscription: {
            select: {
              user: {
                select: {
                  address: true,
                },
              },
            },
          },
        },
      });

    if (!box) {
      throw new NotFoundException(
        'Box not found',
      );
    }

    return {
      boxId: box.id,
      status: box.status,
      shippedAt: box.shippedAt,
      returnedAt: box.returnedAt,
      address: box.subscription.user.address,
    };
  }

  // Mark box as shipped
async shipBox(boxId: number) {
  const box = await this.prisma.clothingBox.findUnique({
    where: {
      id: boxId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!box) {
    throw new NotFoundException('Box not found');
  }

  if (box.status !== 'PREPARING') {
    throw new BadRequestException(
      'Only preparing boxes can be shipped',
    );
  }

  return this.prisma.clothingBox.update({
    where: {
      id: boxId,
    },
    data: {
      status: 'SHIPPED',
      shippedAt: new Date(),
    },
  });
}

  // Request pickup for an old box
  async requestPickup(
    userId: number,
    boxId: number,
  ) {
    const box =
      await this.prisma.clothingBox.findFirst({
        where: {
          id: boxId,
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

    if (!box) {
      throw new NotFoundException(
        'Box not found',
      );
    }

    if (box.status !== 'DELIVERED') {
      throw new BadRequestException(
        'Only delivered boxes can be picked up',
      );
    }

    const existingRequest =
      await this.prisma.pickupRequest.findFirst({
        where: {
          boxId,
          status: {
            in: ['PENDING', 'SCHEDULED'],
          },
        },
        select: {
          id: true,
          status: true,
        },
      });

    if (existingRequest) {
      throw new BadRequestException(
        'A pickup request already exists for this box',
      );
    }

    return this.prisma.pickupRequest.create({
      data: {
        boxId,
      },
    });
  }

  // Confirm box return
async returnBox(boxId: number) {
  const box = await this.prisma.clothingBox.findUnique({
    where: {
      id: boxId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!box) {
    throw new NotFoundException('Box not found');
  }

  if (box.status !== 'DELIVERED') {
    throw new BadRequestException(
      'Only delivered boxes can be returned',
    );
  }

  return this.prisma.clothingBox.update({
    where: {
      id: boxId,
    },
    data: {
      status: 'RETURNED',
      returnedAt: new Date(),
    },
  });
}}