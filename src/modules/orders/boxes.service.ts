import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import {
  BoxStatus,
  CleaningStatus,
  ClothingStatus,
  RentalStatus,
  SubscriptionStatus,
} from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prismaService.js';
import { paginationMeta } from '../../common/utils/pagination.js';
import { currentUserDto } from '../../user/dto/currentUserDto.js';
import { UserRole } from '../../common/enums/index.js';
import { BoxQueryDto, PrepareBoxDto } from './dto/order.dto.js';

type BoxClient = Pick<Prisma.TransactionClient, 'clothingBox'>;

const BOX_INCLUDE = {
  boxItems: {
    include: {
      clothingItem: {
        select: {
          id: true,
          name: true,
          category: true,
          size: true,
          salePrice: true,
        },
      },
    },
  },
} satisfies Prisma.ClothingBoxInclude;

@Injectable()
export class BoxesService {
  constructor(private readonly prisma: PrismaService) {}

  async prepare(subscriptionId: number, dto: PrepareBoxDto) {
    const ids = [...new Set(dto.itemIds)];
    if (ids.length !== dto.itemIds.length) {
      throw new BadRequestException(
        'Duplicate clothing item IDs are not allowed',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const subscription = await tx.subscription.findUnique({
        where: { id: subscriptionId },
        include: { plan: true },
      });
      if (!subscription) throw new NotFoundException('Subscription not found');
      if (subscription.status !== SubscriptionStatus.ACTIVE) {
        throw new ConflictException('Subscription is not active');
      }
      if (ids.length > subscription.plan.itemsCount) {
        throw new BadRequestException(
          `This plan allows at most ${subscription.plan.itemsCount} items per box`,
        );
      }

      const preparing = await tx.clothingBox.findFirst({
        where: { subscriptionId, status: BoxStatus.PREPARING },
        select: { id: true },
      });
      if (preparing)
        throw new ConflictException('A box is already being prepared');

      const reservedItems = await tx.rental.count({
        where: {
          clothingItemId: { in: ids },
          status: {
            in: [
              RentalStatus.PENDING,
              RentalStatus.ACTIVE,
              RentalStatus.OVERDUE,
            ],
          },
        },
      });
      if (reservedItems > 0) {
        throw new ConflictException('Some items are reserved for rental');
      }

      const claimed = await tx.clothingItem.updateMany({
        where: { id: { in: ids }, status: ClothingStatus.AVAILABLE },
        data: { status: ClothingStatus.IN_BOX },
      });
      if (claimed.count !== ids.length) {
        throw new ConflictException('Some items are not available');
      }

      return tx.clothingBox.create({
        data: {
          subscriptionId,
          boxItems: {
            create: ids.map((clothingItemId) => ({ clothingItemId })),
          },
        },
        include: BOX_INCLUDE,
      });
    });
  }

  ship(id: number) {
    return this.transition(id, BoxStatus.PREPARING, BoxStatus.SHIPPED, {
      shippedAt: new Date(),
    });
  }

  deliver(id: number) {
    return this.transition(id, BoxStatus.SHIPPED, BoxStatus.DELIVERED);
  }

  async receiveReturn(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const claimed = await tx.clothingBox.updateMany({
        where: { id, status: BoxStatus.DELIVERED },
        data: { status: BoxStatus.RETURNED, returnedAt: new Date() },
      });
      if (claimed.count === 0)
        await this.failTransition(tx, id, BoxStatus.DELIVERED);

      const pendingItems = await tx.boxItem.findMany({
        where: { boxId: id },
        select: { clothingItemId: true },
      });

      let itemsSentToCleaning = 0;
      for (const boxItem of pendingItems) {
        const moved = await tx.clothingItem.updateMany({
          where: { id: boxItem.clothingItemId, status: ClothingStatus.IN_BOX },
          data: { status: ClothingStatus.CLEANING },
        });
        if (moved.count === 1) {
          await tx.cleaningRecord.create({
            data: {
              clothingItemId: boxItem.clothingItemId,
              method: 'STANDARD',
              status: CleaningStatus.IN_PROGRESS,
            },
          });
          itemsSentToCleaning++;
        }
      }

      return { message: 'Box received', itemsSentToCleaning };
    });
  }

  findMine(user: currentUserDto, query: BoxQueryDto) {
    return this.paginate({ subscription: { userId: user.userId } }, query);
  }

  findAll(query: BoxQueryDto) {
    return this.paginate({}, query);
  }

  async findOne(id: number, user: currentUserDto) {
    const box = await this.prisma.clothingBox.findUnique({
      where: { id },
      include: { ...BOX_INCLUDE, subscription: { select: { userId: true } } },
    });
    if (
      !box ||
      (user.role === UserRole.PARENT && box.subscription.userId !== user.userId)
    ) {
      throw new NotFoundException('Box not found');
    }
    return box;
  }

  private async transition(
    id: number,
    from: BoxStatus,
    to: BoxStatus,
    extra: Prisma.ClothingBoxUpdateManyMutationInput = {},
  ) {
    const result = await this.prisma.clothingBox.updateMany({
      where: { id, status: from },
      data: { status: to, ...extra },
    });
    if (result.count === 0) await this.failTransition(this.prisma, id, from);
    return { message: `Box ${to.toLowerCase()}` };
  }

  private async failTransition(
    client: BoxClient,
    id: number,
    expected: BoxStatus,
  ): Promise<never> {
    const exists = await client.clothingBox.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('Box not found');
    throw new ConflictException(`Box must be ${expected} for this action`);
  }

  private async paginate(
    base: Prisma.ClothingBoxWhereInput,
    query: BoxQueryDto,
  ) {
    const { page = 1, limit = 10, status } = query;
    const where: Prisma.ClothingBoxWhereInput = {
      ...base,
      ...(status && { status }),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.clothingBox.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'desc' },
        include: BOX_INCLUDE,
      }),
      this.prisma.clothingBox.count({ where }),
    ]);
    return { data, meta: paginationMeta(total, page, limit) };
  }
}
