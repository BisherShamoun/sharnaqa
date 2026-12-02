
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { BoxesQueryDto } from './dto/boxes-query.dto.js';
import { CreateBoxDto } from './dto/create-box.dto.js';
import { UpdateBoxItemsDto } from './dto/update-box.dto.js';
import { PrismaService } from '../prisma/prismaService.js';

@Injectable()
export class BoxesService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Create a new clothing box (Admin)
  async createBox(dto: CreateBoxDto) {
    if (
      new Set(dto.clothingItemIds).size !==
      dto.clothingItemIds.length
    ) {
      throw new BadRequestException(
        'Duplicate clothing item IDs are not allowed',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Check subscription
      const subscription =
        await tx.subscription.findUnique({
          where: {
            id: dto.subscriptionId,
          },
          select: {
            id: true,
            status: true,
            plan: {
              select: {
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

      if (subscription.status !== 'ACTIVE') {
        throw new BadRequestException(
          'Subscription is not active',
        );
      }

      // Check plan item limit
      if (
        dto.clothingItemIds.length >
        subscription.plan.itemsCount
      ) {
        throw new BadRequestException(
          'Number of clothing items exceeds the subscription plan limit',
        );
      }

      // Check clothing items
      const items = await tx.clothingItem.findMany({
        where: {
          id: {
            in: dto.clothingItemIds,
          },
          status: 'AVAILABLE',
        },
        select: {
          id: true,
        },
      });

      if (items.length !== dto.clothingItemIds.length) {
        throw new BadRequestException(
          'Some clothing items do not exist or are not available',
        );
      }

      // Reserve clothing items
      const updatedItems =
        await tx.clothingItem.updateMany({
          where: {
            id: {
              in: dto.clothingItemIds,
            },
            status: 'AVAILABLE',
          },
          data: {
            status: 'IN_BOX',
          },
        });

      if (
        updatedItems.count !==
        dto.clothingItemIds.length
      ) {
        throw new BadRequestException(
          'Some clothing items are no longer available',
        );
      }

      // Create box
      return tx.clothingBox.create({
        data: {
          subscriptionId: dto.subscriptionId,
          boxItems: {
            create: dto.clothingItemIds.map((id) => ({
              clothingItemId: id,
            })),
          },
        },
        include: {
          boxItems: {
            include: {
              clothingItem: true,
            },
          },
        },
      });
    });
  }

  // Get all boxes belonging to the parent
  async findAll(userId: number, dto: BoxesQueryDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 10;

    const where = {
      subscription: {
        is: {
          userId,
        },
      },
      ...(dto.status && {
        status: dto.status,
      }),
    };

    const [boxes, total] = await this.prisma.$transaction([
      this.prisma.clothingBox.findMany({
        where,
        include: {
          boxItems: {
            include: {
              clothingItem: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.clothingBox.count({
        where,
      }),
    ]);

    return {
      data: boxes,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Get a specific box belonging to the parent
  async findOne(userId: number, boxId: number) {
    const box = await this.prisma.clothingBox.findFirst({
      where: {
        id: boxId,
        subscription: {
          is: {
            userId,
          },
        },
      },
      include: {
        boxItems: {
          include: {
            clothingItem: true,
          },
        },
      },
    });

    if (!box) {
      throw new NotFoundException(
        'Box not found',
      );
    }

    return box;
  }

  // Update box items before shipping (Parent)
  async updateItems(
    userId: number,
    boxId: number,
    dto: UpdateBoxItemsDto,
  ) {
    if (
      new Set(dto.clothingItemIds).size !==
      dto.clothingItemIds.length
    ) {
      throw new BadRequestException(
        'Duplicate clothing item IDs are not allowed',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Find box and check ownership
      const box = await tx.clothingBox.findFirst({
        where: {
          id: boxId,
          subscription: {
            is: {
              userId,
            },
          },
        },
        include: {
          boxItems: {
            select: {
              clothingItemId: true,
            },
          },
          subscription: {
            select: {
              plan: {
                select: {
                  itemsCount: true,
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

      if (box.status !== 'PREPARING') {
        throw new BadRequestException(
          'Box items can only be updated before shipping',
        );
      }

      // Check plan item limit
      if (
        dto.clothingItemIds.length >
        box.subscription.plan.itemsCount
      ) {
        throw new BadRequestException(
          'Number of clothing items exceeds the subscription plan limit',
        );
      }

      const oldIds = box.boxItems.map(
        (item) => item.clothingItemId,
      );

      const removedIds = oldIds.filter(
        (id) => !dto.clothingItemIds.includes(id),
      );

      const addedIds = dto.clothingItemIds.filter(
        (id) => !oldIds.includes(id),
      );

      // Check newly added items
      if (addedIds.length > 0) {
        const availableItems =
          await tx.clothingItem.findMany({
            where: {
              id: {
                in: addedIds,
              },
              status: 'AVAILABLE',
            },
            select: {
              id: true,
            },
          });

        if (availableItems.length !== addedIds.length) {
          throw new BadRequestException(
            'Some new clothing items are not available',
          );
        }
      }

      // Release removed items
      if (removedIds.length > 0) {
        const releasedItems =
          await tx.clothingItem.updateMany({
            where: {
              id: {
                in: removedIds,
              },
              status: 'IN_BOX',
            },
            data: {
              status: 'AVAILABLE',
            },
          });

        if (releasedItems.count !== removedIds.length) {
          throw new BadRequestException(
            'Could not release some removed clothing items',
          );
        }
      }

      // Reserve newly added items
      if (addedIds.length > 0) {
        const reservedItems =
          await tx.clothingItem.updateMany({
            where: {
              id: {
                in: addedIds,
              },
              status: 'AVAILABLE',
            },
            data: {
              status: 'IN_BOX',
            },
          });

        if (reservedItems.count !== addedIds.length) {
          throw new BadRequestException(
            'Some clothing items are no longer available',
          );
        }
      }

      // Replace old box items with new items
      await tx.boxItem.deleteMany({
        where: {
          boxId,
        },
      });

      await tx.boxItem.createMany({
        data: dto.clothingItemIds.map((id) => ({
          boxId,
          clothingItemId: id,
        })),
      });

      return tx.clothingBox.findUnique({
        where: {
          id: boxId,
        },
        include: {
          boxItems: {
            include: {
              clothingItem: true,
            },
          },
        },
      });
    });
  }

  // Parent confirms receipt of the box
  async confirmReceipt(userId: number, boxId: number) {
    const box = await this.prisma.clothingBox.findFirst({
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

    if (box.status !== 'SHIPPED') {
      throw new BadRequestException(
        'Only shipped boxes can be confirmed',
      );
    }

    const updatedBox =
      await this.prisma.clothingBox.updateMany({
        where: {
          id: boxId,
          status: 'SHIPPED',
          subscription: {
            is: {
              userId,
            },
          },
        },
        data: {
          status: 'DELIVERED',
        },
      });

    if (updatedBox.count === 0) {
      throw new BadRequestException(
        'Box status has changed. Please try again',
      );
    }

    return this.prisma.clothingBox.findUnique({
      where: {
        id: boxId,
      },
    });
  }
}
