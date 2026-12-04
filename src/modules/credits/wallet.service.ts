import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { WalletQueryDto } from './dto/wallet-query.dto.js';
import {
  Prisma,
  ReferenceType,
  WalletTransactionType,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prismaService.js';

export type Tx = Prisma.TransactionClient;
type Amount = number | string | Prisma.Decimal;
type Refs = {
  refType: ReferenceType;
  refId: number;
  tradeInId?: number;
  paymentId?: number;
};
@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  // credit/debit take the caller's transaction client so the wallet change
  // commits or rolls back together with the order/rental/trade-in.
  async credit(
    tx: Tx,
    userId: number,
    amount: Amount,
    type: WalletTransactionType,
    refs: Refs,
  ) {
    const amt = this.toPositive(amount);

    const user = await tx.user.update({
      where: { id: userId },
      data: { walletBalance: { increment: amt } },
      select: { walletBalance: true },
    });

    return tx.walletTransaction.create({
      data: {
        userId,
        amount: amt,
        balanceAfter: user.walletBalance,
        type,
        ...refs,
      },
    });
  }

  async debit(
    tx: Tx,
    userId: number,
    amount: Amount,
    type: WalletTransactionType,
    refs: Refs,
  ) {
    const amt = this.toPositive(amount);

    // Condition + decrement in ONE atomic statement: no overspending
    // even when two purchases hit at the same moment.
    const [user] = await tx.user.updateManyAndReturn({
      where: { id: userId, walletBalance: { gte: amt } },
      data: { walletBalance: { decrement: amt } },
      select: { walletBalance: true },
    });
    if (!user) {
      throw new ConflictException('Insufficient wallet balance');
    }

    return tx.walletTransaction.create({
      data: {
        userId,
        amount: amt.neg(),
        balanceAfter: user.walletBalance,
        type,
        ...refs,
      },
    });
  }

  async getBalance(userId: number) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { walletBalance: true },
    });
    return { balance: user.walletBalance };
  }

  async listTransactions(userId: number, query: WalletQueryDto) {
    const { page = 1, limit = 10, type } = query;
    const where: Prisma.WalletTransactionWhereInput = {
      userId,
      ...(type && { type }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.walletTransaction.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { transactedAt: 'desc' },
      }),
      this.prisma.walletTransaction.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  private toPositive(amount: Amount): Prisma.Decimal {
    const d = new Prisma.Decimal(amount);
    if (!d.isFinite() || d.lte(0)) {
      throw new BadRequestException('Amount must be greater than zero');
    }
    return d;
  }
}
