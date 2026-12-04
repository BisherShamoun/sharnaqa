import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import {
  ClothingStatus,
  OrderStatus,
  RentalStatus,
} from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prismaService.js';
import { PaymentService } from '../credits/payment.service.js';
import { paginationMeta } from '../../common/utils/pagination.js';
import { currentUserDto } from '../../user/dto/currentUserDto.js';
import { CreatePurchaseDto, PurchaseQueryDto } from './dto/order.dto.js';

@Injectable()
export class PurchasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentService,
  ) {}

  create(dto: CreatePurchaseDto, user: currentUserDto) {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.clothingItem.findUnique({
        where: { id: dto.clothingItemId },
      });
      if (!item) throw new NotFoundException('Item not found');

      if (item.status === ClothingStatus.IN_BOX) {
        const ownedBoxItem = await tx.boxItem.findFirst({
          where: {
            clothingItemId: item.id,
            box: { subscription: { userId: user.userId } },
          },
          select: { id: true },
        });
        if (!ownedBoxItem)
          throw new ForbiddenException(
            "This item is in another customer's box",
          );
      } else if (item.status !== ClothingStatus.AVAILABLE) {
        throw new ConflictException('Item is not available for purchase');
      }

      const liveRental = await tx.rental.findFirst({
        where: {
          clothingItemId: item.id,
          status: {
            in: [
              RentalStatus.PENDING,
              RentalStatus.ACTIVE,
              RentalStatus.OVERDUE,
            ],
          },
        },
        select: { id: true },
      });
      if (liveRental)
        throw new ConflictException('Item is reserved for rental');

      const claimed = await tx.clothingItem.updateMany({
        where: { id: item.id, status: item.status },
        data: { status: ClothingStatus.SOLD },
      });
      if (claimed.count !== 1)
        throw new ConflictException('Item was just taken');

      const purchase = await tx.purchase.create({
        data: {
          userId: user.userId,
          clothingItemId: item.id,
          price: item.salePrice,
          status: OrderStatus.PAID,
        },
      });

      await this.payments.payFromWallet(tx, {
        userId: user.userId,
        amount: item.salePrice.toString(),
        type: 'PURCHASE',
        purchaseId: purchase.id,
      });

      return purchase;
    });
  }

  findMine(user: currentUserDto, query: PurchaseQueryDto) {
    return this.paginate({ userId: user.userId }, query);
  }

  findAll(query: PurchaseQueryDto) {
    return this.paginate({}, query);
  }

  private async paginate(
    base: Prisma.PurchaseWhereInput,
    query: PurchaseQueryDto,
  ) {
    const { page = 1, limit = 10, status } = query;
    const where: Prisma.PurchaseWhereInput = {
      ...base,
      ...(status && { status }),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.purchase.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'desc' },
        include: {
          clothingItem: { select: { id: true, name: true, size: true } },
        },
      }),
      this.prisma.purchase.count({ where }),
    ]);
    return { data, meta: paginationMeta(total, page, limit) };
  }
}
