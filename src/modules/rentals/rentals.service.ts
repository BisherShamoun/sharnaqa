import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ClothingItemsService } from '../clothing-items/clothing-items.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { ItemStatus, RentalStatus } from '../generated/prisma/enums.js';
import { PaymentService } from '../credits/payment.service.js';
import { paginationMeta } from '../common/utils/pagination.js';
import { daysBetween, toDay, today } from '../common/utils/dates.js';
import { UserRole } from '../common/Enums/index.js';
import { currentUserDto } from '../user/dto/currentUserDto.js';
import { CreateRentalDto, RentalQueryDto } from './dto/rental.dto.js';

const MAX_DAYS = 14;
const LIVE = [RentalStatus.RESERVED, RentalStatus.ACTIVE];

@Injectable()
export class RentalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentService,
    private readonly clothingItems: ClothingItemsService,
  ) {}

  async create(dto: CreateRentalDto, user: currentUserDto) {
    const start = toDay(dto.startDate);
    const end = toDay(dto.endDate);
    if (start < today()) throw new BadRequestException('Start date is in the past');
    if (end < start) throw new BadRequestException('End date must not be before start date');
    if (daysBetween(start, end) > MAX_DAYS) {
      throw new BadRequestException(`Maximum rental period is ${MAX_DAYS} days`);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const item = await this.clothingItems.findById(tx, dto.clothingItemId);
        if (!item) throw new NotFoundException('Item not found');
        if (item.status !== ItemStatus.AVAILABLE || item.rentPrice === null) {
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
        if (overlap) throw new ConflictException('Item is already reserved for these dates');

        const rental = await tx.rental.create({
          data: {
            userId: user.userId,
            clothingItemId: item.id,
            startDate: start,
            endDate: end,
            price: item.rentPrice,
            status: RentalStatus.RESERVED,
          },
        });

        await this.payments.payFromWallet(tx, {
          userId: user.userId,
          amount: item.rentPrice.toString(),
          type: 'RENTAL',
          rentalId: rental.id,
        });

        return rental;
      });
    } catch (e) {
      // backstop: the DB exclusion constraint rejected a concurrent overlapping reservation
      if (e instanceof Error && e.message.includes('Rental_no_overlap')) {
        throw new ConflictException('Item is already reserved for these dates');
      }
      throw e;
    }
  }

  // Staff hand the outfit over.
  activate(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({ where: { id } });
      if (!rental) throw new NotFoundException('Rental not found');

      const claimed = await tx.rental.updateMany({
        where: { id, status: RentalStatus.RESERVED },
        data: { status: RentalStatus.ACTIVE },
      });
      if (claimed.count === 0) throw new ConflictException('Rental is not reserved');

      const moved = await this.clothingItems.claim(
        tx,
        rental.clothingItemId,
        ItemStatus.AVAILABLE,
        ItemStatus.RENTED,
      );
      if (!moved) throw new ConflictException('Item is not available');

      return { message: 'Rental started' };
    });
  }

  // Outfit comes back -> straight to the cleaning queue.
  returnRental(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({ where: { id } });
      if (!rental) throw new NotFoundException('Rental not found');

      const claimed = await tx.rental.updateMany({
        where: { id, status: { in: [RentalStatus.ACTIVE, RentalStatus.OVERDUE] } },
        data: { status: RentalStatus.RETURNED },
      });
      if (claimed.count === 0) throw new ConflictException('Rental is not active');

      await this.clothingItems.sendToCleaning(tx, rental.clothingItemId, ItemStatus.RENTED);

      return { message: 'Rental returned, item sent to cleaning' };
    });
  }

  // Parents can cancel their own reservation before handover; the price is refunded.
  cancel(id: number, user: currentUserDto) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findFirst({
        where: { id, ...(user.role === UserRole.PARENT && { userId: user.userId }) },
      });
      if (!rental) throw new NotFoundException('Rental not found');

      const claimed = await tx.rental.updateMany({
        where: { id, status: RentalStatus.RESERVED },
        data: { status: RentalStatus.CANCELLED },
      });
      if (claimed.count === 0) throw new ConflictException('Only reserved rentals can be cancelled');

      await this.payments.refundToWallet(tx, {
        userId: rental.userId,
        amount: rental.price.toString(),
        rentalId: rental.id,
      });

      return { message: 'Rental cancelled and refunded' };
    });
  }

  findMine(user: currentUserDto, query: RentalQueryDto) {
    return this.paginate({ userId: user.userId }, query);
  }

  findAll(query: RentalQueryDto) {
    return this.paginate({}, query);
  }

  private async paginate(base: Prisma.RentalWhereInput, query: RentalQueryDto) {
    const { page = 1, limit = 10, status } = query;
    const where: Prisma.RentalWhereInput = { ...base, ...(status && { status }) };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.rental.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'desc' },
        include: { clothingItem: { select: { id: true, name: true, size: true } } },
      }),
      this.prisma.rental.count({ where }),
    ]);

    return { data, meta: paginationMeta(total, page, limit) };
  }
}
