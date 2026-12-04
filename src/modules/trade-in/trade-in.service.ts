import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  TradeInStatus,
  ReferenceType,
  WalletTransactionType,
} from '../../generated/prisma/enums.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prismaService.js';
import { WalletService } from '../credits/wallet.service.js';
import { CreateTradeInDto } from './dto/create-trade-in.dto.js';
import { ReviewTradeInDto } from './dto/review-trade-in.dto.js';

@Injectable()
export class TradeInService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallet: WalletService,
  ) {}

  create(userId: number, dto: CreateTradeInDto) {
    return this.prisma.tradeIn.create({
      data: {
        userId,
        description: dto.description,
        status: TradeInStatus.PENDING,
      },
    });
  }

  findAll() {
    return this.prisma.tradeIn.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const record = await this.prisma.tradeIn.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Trade-in not found');
    return record;
  }

  async approve(id: number, dto: ReviewTradeInDto) {
    const amount = new Prisma.Decimal(dto.creditValue);
    if (!amount.isFinite() || amount.lte(0)) {
      throw new BadRequestException('Credit value must be greater than zero');
    }

    return this.prisma.$transaction(async (tx) => {
      const tradeIn = await tx.tradeIn.findUnique({ where: { id } });
      if (!tradeIn) throw new NotFoundException('Trade-in not found');

      const claimed = await tx.tradeIn.updateMany({
        where: {
          id,
          status: { in: [TradeInStatus.PENDING, TradeInStatus.INSPECTING] },
        },
        data: { status: TradeInStatus.APPROVED, creditValue: amount },
      });
      if (claimed.count !== 1) {
        throw new ConflictException(
          'Only pending or inspecting trade-ins can be approved',
        );
      }

      await this.wallet.credit(
        tx,
        tradeIn.userId,
        amount,
        WalletTransactionType.CREDIT,
        {
          refType: ReferenceType.TRADE_IN,
          refId: tradeIn.id,
          tradeInId: tradeIn.id,
        },
      );

      return tx.tradeIn.findUniqueOrThrow({ where: { id } });
    });
  }

  async reject(id: number) {
    const result = await this.prisma.tradeIn.updateMany({
      where: {
        id,
        status: { in: [TradeInStatus.PENDING, TradeInStatus.INSPECTING] },
      },
      data: { status: TradeInStatus.REJECTED },
    });
    if (result.count === 0) {
      const exists = await this.prisma.tradeIn.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!exists) throw new NotFoundException('Trade-in not found');
      throw new ConflictException(
        'Only pending or inspecting trade-ins can be rejected',
      );
    }
    return { message: 'Trade-in rejected' };
  }

  async remove(id: number) {
    const tradeIn = await this.findOne(id);
    if (tradeIn.status === TradeInStatus.APPROVED) {
      throw new ConflictException('Approved trade-ins cannot be deleted');
    }
    await this.prisma.tradeIn.delete({ where: { id } });
    return { message: 'Trade-in deleted successfully' };
  }
}
