import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CreateRentalDto, RentalQueryDto } from './dto/rental.dto.js';

import {
  CleaningStatus,
  ClothingStatus,
  ReferenceType,
  RentalStatus,
  Role,
  WalletTransactionType,
} from '../../generated/prisma/enums.js';

import { PrismaService } from '../../prisma/prismaService.js';
import { Prisma } from '../../generated/prisma/client.js';
import { paginationMeta } from '../../common/utils/pagination.js';
import { AuthenticatedUser } from '../../auth/jwt.strategy.js';
import { daysBetween, today, toDay } from '../../common/utils/dates.js';

const MAX_DAYS = 14;

// PENDING = reserved and paid, waiting for hand-over.
// ACTIVE = outfit is with the customer.
const LIVE = [RentalStatus.PENDING, RentalStatus.ACTIVE, RentalStatus.OVERDUE];

type Tx = Prisma.TransactionClient;

@Injectable()
export class RentalsService {
  constructor(private readonly prisma: PrismaService) {}

  // --------------------------------------------------------------- CREATE
  async create(dto: CreateRentalDto, user: AuthenticatedUser) {
    if (user.role !== Role.PARENT) {
      throw new ForbiddenException('Only parents can rent items');
    }

    const start = toDay(dto.startDate);
    const end = toDay(dto.endDate);

    if (start < today()) {
      throw new BadRequestException('Start date is in the past');
    }

    if (end < start) {
      throw new BadRequestException('End date must not be before start date');
    }

    if (daysBetween(start, end) > MAX_DAYS) {
      throw new BadRequestException(
        `Maximum rental period is ${MAX_DAYS} days`,
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const item = await tx.clothingItem.findUnique({
          where: { id: dto.clothingItemId },
        });

        if (!item) {
          throw new NotFoundException('Item not found');
        }

        if (item.status !== ClothingStatus.AVAILABLE) {
          throw new ConflictException('Item is not available for rent');
        }
        if (item.rentPrice.lte(0)) {
          throw new BadRequestException(
            'Rental price must be greater than zero',
          );
        }

        // Check for overlapping rentals.
        const overlap = await tx.rental.findFirst({
          where: {
            clothingItemId: item.id,
            status: { in: LIVE },
            startDate: { lte: end },
            endDate: { gte: start },
          },
          select: { id: true },
        });

        if (overlap) {
          throw new ConflictException(
            'Item is already reserved for these dates',
          );
        }

        // Reserve the physical item atomically. PENDING rentals already hold inventory.
        const reserved = await tx.clothingItem.updateMany({
          where: { id: item.id, status: ClothingStatus.AVAILABLE },
          data: { status: ClothingStatus.RENTED },
        });
        if (reserved.count !== 1) {
          throw new ConflictException('Item was just reserved');
        }

        const rental = await tx.rental.create({
          data: {
            userId: user.userId,
            clothingItemId: item.id,
            startDate: start,
            endDate: end,
            price: item.rentPrice,
            status: RentalStatus.PENDING,
          },
        });

        // Charge wallet in the same transaction.
        await this.debitWallet(tx, user.userId, item.rentPrice, rental.id);

        return rental;
      });
    } catch (e) {
      // Handle database exclusion constraint.
      if (e instanceof Error && e.message.includes('Rental_no_overlap')) {
        throw new ConflictException('Item is already reserved for these dates');
      }

      throw e;
    }
  }

  // --------------------------------------------------------------- ACTIVATE
  // Admin: hand the outfit over to the customer.
  activate(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({
        where: { id },
      });

      if (!rental) {
        throw new NotFoundException('Rental not found');
      }

      const claimed = await tx.rental.updateMany({
        where: {
          id,
          status: RentalStatus.PENDING,
        },
        data: {
          status: RentalStatus.ACTIVE,
        },
      });

      if (claimed.count === 0) {
        throw new ConflictException('Rental is not pending');
      }

      // The item was reserved when the PENDING rental was created.
      const item = await tx.clothingItem.findFirst({
        where: { id: rental.clothingItemId, status: ClothingStatus.RENTED },
        select: { id: true },
      });
      if (!item) {
        throw new ConflictException('Reserved item is no longer available');
      }

      return {
        message: 'Rental started',
      };
    });
  }

  // ----------------------------------------------------------- RETURN RENTAL
  // Admin: returned outfit goes to the cleaning queue.
  returnRental(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({
        where: { id },
      });

      if (!rental) {
        throw new NotFoundException('Rental not found');
      }

      const claimed = await tx.rental.updateMany({
        where: {
          id,
          status: {
            in: [RentalStatus.ACTIVE, RentalStatus.OVERDUE],
          },
        },
        data: {
          status: RentalStatus.RETURNED,
        },
      });

      if (claimed.count === 0) {
        throw new ConflictException('Rental is not active');
      }

      const moved = await tx.clothingItem.updateMany({
        where: {
          id: rental.clothingItemId,
          status: ClothingStatus.RENTED,
        },
        data: {
          status: ClothingStatus.CLEANING,
        },
      });

      if (moved.count !== 1) {
        throw new ConflictException('Item is not currently rented');
      }

      if (moved.count === 1) {
        await tx.cleaningRecord.create({
          data: {
            clothingItemId: rental.clothingItemId,
            method: 'STANDARD',
            status: CleaningStatus.IN_PROGRESS,
          },
        });
      }

      return {
        message: 'Rental returned, item sent to cleaning',
      };
    });
  }

  // ---------------------------------------------------------------- CANCEL
  // Cancel pending reservation and refund the customer.
  cancel(id: number, user: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findFirst({
        where: {
          id,
          ...(user.role === Role.PARENT && {
            userId: user.userId,
          }),
        },
      });

      if (!rental) {
        throw new NotFoundException('Rental not found');
      }

      const claimed = await tx.rental.updateMany({
        where: {
          id,
          status: RentalStatus.PENDING,
        },
        data: {
          status: RentalStatus.CANCELLED,
        },
      });

      if (claimed.count === 0) {
        throw new ConflictException('Only pending rentals can be cancelled');
      }

      const released = await tx.clothingItem.updateMany({
        where: { id: rental.clothingItemId, status: ClothingStatus.RENTED },
        data: { status: ClothingStatus.AVAILABLE },
      });
      if (released.count !== 1) {
        throw new ConflictException('Reserved item could not be released');
      }

      await this.refundWallet(tx, rental.userId, rental.price, rental.id);

      return {
        message: 'Rental cancelled and refunded',
      };
    });
  }

  // ------------------------------------------------------------------ LISTS
  findMine(user: AuthenticatedUser, query: RentalQueryDto) {
    return this.paginate({ userId: user.userId }, query);
  }

  findAll(query: RentalQueryDto) {
    return this.paginate({}, query);
  }

  private async paginate(base: Prisma.RentalWhereInput, query: RentalQueryDto) {
    const { page = 1, limit = 10, status } = query;

    const where: Prisma.RentalWhereInput = {
      ...base,
      ...(status && { status }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.rental.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: {
          id: 'desc',
        },
        include: {
          clothingItem: {
            select: {
              id: true,
              name: true,
              size: true,
            },
          },
        },
      }),

      this.prisma.rental.count({ where }),
    ]);

    return {
      data,
      meta: paginationMeta(total, page, limit),
    };
  }

  // --------------------------------------------------------------- WALLET
  // Debit wallet and record the transaction.
  private async debitWallet(
    tx: Tx,
    userId: number,
    amount: Prisma.Decimal,
    rentalId: number,
  ) {
    const payment = await tx.payment.create({
      data: {
        userId,
        amount,
        type: 'WALLET',
        refType: ReferenceType.RENTAL,
        refId: rentalId,
      },
    });

    const [user] = await tx.user.updateManyAndReturn({
      where: { id: userId, walletBalance: { gte: amount } },
      data: { walletBalance: { decrement: amount } },
      select: { walletBalance: true },
    });
    if (!user) {
      throw new ConflictException('Insufficient wallet balance');
    }

    await tx.walletTransaction.create({
      data: {
        userId,
        amount: amount.neg(),
        balanceAfter: user.walletBalance,
        type: WalletTransactionType.DEBIT,
        refType: ReferenceType.RENTAL,
        refId: rentalId,
        paymentId: payment.id,
      },
    });
  }

  // Refund wallet and record the transaction.
  private async refundWallet(
    tx: Tx,
    userId: number,
    amount: Prisma.Decimal,
    rentalId: number,
  ) {
    const payment = await tx.payment.create({
      data: {
        userId,
        amount,
        type: 'REFUND',
        refType: ReferenceType.RENTAL,
        refId: rentalId,
      },
    });

    const user = await tx.user.update({
      where: { id: userId },
      data: { walletBalance: { increment: amount } },
      select: { walletBalance: true },
    });

    await tx.walletTransaction.create({
      data: {
        userId,
        amount,
        balanceAfter: user.walletBalance,
        type: WalletTransactionType.CREDIT,
        refType: ReferenceType.RENTAL,
        refId: rentalId,
        paymentId: payment.id,
      },
    });
  }
}
