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
import { currentUserDto } from '../../user/dto/currentUserDto.js';
import { UserRole } from '../../common/enums/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import { paginationMeta } from '../../common/utils/pagination.js';
import { AuthenticatedUser } from '../../auth/jwt.strategy.js';
import { daysBetween, today, toDay } from '../../common/utils/dates.js';

const MAX_DAYS = 14;
// PENDING = reserved and paid, waiting for the hand-over. ACTIVE = outfit is with the customer.
const LIVE = [RentalStatus.PENDING, RentalStatus.ACTIVE];

type Tx = Prisma.TransactionClient;

@Injectable()
export class RentalsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------- create
  async create(dto: CreateRentalDto, user: AuthenticatedUser) {
    if (user.role !== Role.PARENT) {
      throw new ForbiddenException('Only parents can rent items');
    }

    const start = toDay(dto.startDate);
    const end = toDay(dto.endDate);
    if (start < today())
      throw new BadRequestException('Start date is in the past');
    if (end < start)
      throw new BadRequestException('End date must not be before start date');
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
        if (!item) throw new NotFoundException('Item not found');
        if (item.status !== ClothingStatus.AVAILABLE) {
          throw new ConflictException('Item is not available for rent');
        }

        const overlap = await tx.rental.findFirst({
          where: {
            clothingItemId: item.id,
            status: { in: LIVE },
            startDate: { lte: end },
            endDate: { gte: start },
          },
          select: { id: true },
        });
        if (overlap)
          throw new ConflictException(
            'Item is already reserved for these dates',
          );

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

        // charge the wallet in the SAME transaction: no payment -> no rental
        await this.debitWallet(tx, user.userId, item.rentPrice, rental.id);

        return rental;
      });
    } catch (e) {
      // backstop: DB exclusion constraint (see rentals-constraints.sql) rejected a concurrent booking
      if (e instanceof Error && e.message.includes('Rental_no_overlap')) {
        throw new ConflictException('Item is already reserved for these dates');
      }
      throw e;
    }
  }

  // ------------------------------------------- admin: hand the outfit over
  activate(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({ where: { id } });
      if (!rental) throw new NotFoundException('Rental not found');

      const claimed = await tx.rental.updateMany({
        where: { id, status: RentalStatus.PENDING },
        data: { status: RentalStatus.ACTIVE },
      });
      if (claimed.count === 0)
        throw new ConflictException('Rental is not pending');

      // atomic compare-and-set: only an AVAILABLE item can leave the warehouse
      const item = await tx.clothingItem.updateMany({
        where: { id: rental.clothingItemId, status: ClothingStatus.AVAILABLE },
        data: { status: ClothingStatus.RENTED },
      });
      if (item.count === 0)
        throw new ConflictException('Item is not available');

      return { message: 'Rental started' };
    });
  }

  // ---------------------------- admin: outfit comes back -> cleaning queue
  returnRental(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({ where: { id } });
      if (!rental) throw new NotFoundException('Rental not found');

      const claimed = await tx.rental.updateMany({
        where: {
          id,
          status: { in: [RentalStatus.ACTIVE, RentalStatus.OVERDUE] },
        },
        data: { status: RentalStatus.RETURNED },
      });
      if (claimed.count === 0)
        throw new ConflictException('Rental is not active');

      const moved = await tx.clothingItem.updateMany({
        where: { id: rental.clothingItemId, status: ClothingStatus.RENTED },
        data: { status: ClothingStatus.CLEANING },
      });
      if (moved.count === 1) {
        await tx.cleaningRecord.create({
          data: {
            clothingItemId: rental.clothingItemId,
            method: 'STANDARD',
            status: CleaningStatus.IN_PROGRESS,
          },
        });
      }

      return { message: 'Rental returned, item sent to cleaning' };
    });
  }

  // ----------- cancel a reservation before hand-over (the price is refunded)
  cancel(id: number, user: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findFirst({
        where: {
          id,
          ...(user.role === Role.PARENT && { userId: user.userId }),
        },
      });
      if (!rental) throw new NotFoundException('Rental not found');

      const claimed = await tx.rental.updateMany({
        where: { id, status: RentalStatus.PENDING },
        data: { status: RentalStatus.CANCELLED },
      });
      if (claimed.count === 0) {
        throw new ConflictException('Only pending rentals can be cancelled');
      }

      await this.refundWallet(tx, rental.userId, rental.price, rental.id);

      return { message: 'Rental cancelled and refunded' };
    });
  }

  // ----------------------------------------------------------------- lists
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
        orderBy: { id: 'desc' },
        include: {
          clothingItem: { select: { id: true, name: true, size: true } },
        },
      }),
      this.prisma.rental.count({ where }),
    ]);

    return { data, meta: paginationMeta(total, page, limit) };
  }

  // ---------------------------------------------------------------- wallet
  // Atomic: the balance check and the decrement are ONE statement, so two
  // simultaneous rentals can never overspend the wallet.
  private async debitWallet(
    tx: Tx,
    userId: number,
    amount: Prisma.Decimal,
    rentalId: number,
  ) {
    const res = await tx.user.updateMany({
      where: { id: userId, walletBalance: { gte: amount } },
      data: { walletBalance: { decrement: amount } },
    });
    if (res.count === 0)
      throw new ConflictException('Insufficient wallet balance');

    await tx.walletTransaction.create({
      data: {
        userId,
        amount,
        type: WalletTransactionType.DEBIT,
        refType: ReferenceType.RENTAL,
        refId: rentalId,
      },
    });
    await tx.payment.create({
      data: {
        userId,
        amount,
        type: 'WALLET',
        refType: ReferenceType.RENTAL,
        refId: rentalId,
      },
    });
  }

  private async refundWallet(
    tx: Tx,
    userId: number,
    amount: Prisma.Decimal,
    rentalId: number,
  ) {
    await tx.user.update({
      where: { id: userId },
      data: { walletBalance: { increment: amount } },
    });
    await tx.walletTransaction.create({
      data: {
        userId,
        amount,
        type: WalletTransactionType.CREDIT,
        refType: ReferenceType.RENTAL,
        refId: rentalId,
      },
    });
    await tx.payment.create({
      data: {
        userId,
        amount,
        type: 'REFUND',
        refType: ReferenceType.RENTAL,
        refId: rentalId,
      },
    });
  }
}
