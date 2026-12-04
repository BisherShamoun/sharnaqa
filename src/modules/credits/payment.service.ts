import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Tx, WalletService } from './wallet.service.js';
import {
  ReferenceType,
  WalletTransactionType,
} from '../../generated/prisma/enums.js';

type PayArgs = {
  userId: number;
  amount: number | string;
  type: 'SUBSCRIPTION' | 'PURCHASE' | 'RENTAL';
  subscriptionId?: number;
  purchaseId?: number;
  rentalId?: number;
};

@Injectable()
export class PaymentService {
  constructor(private readonly wallet: WalletService) {}

  async payFromWallet(tx: Tx, p: PayArgs) {
    const references = [
      { id: p.subscriptionId, type: ReferenceType.SUBSCRIPTION },
      { id: p.purchaseId, type: ReferenceType.PURCHASE },
      { id: p.rentalId, type: ReferenceType.RENTAL },
    ].filter((ref) => ref.id !== undefined);

    if (references.length !== 1) {
      throw new BadRequestException(
        'Exactly one payment reference must be provided',
      );
    }

    const reference = references[0]!;

    const expectedRefType: ReferenceType = {
      SUBSCRIPTION: ReferenceType.SUBSCRIPTION,
      PURCHASE: ReferenceType.PURCHASE,
      RENTAL: ReferenceType.RENTAL,
    }[p.type];

    if (reference.type !== expectedRefType) {
      throw new BadRequestException(
        'Payment type does not match the provided reference',
      );
    }

    const refId = reference.id!;

    const payment = await tx.payment.create({
      data: {
        userId: p.userId,
        amount: p.amount,
        type: p.type,
        refType: reference.type,
        refId,
      },
    });

    await this.wallet.debit(
      tx,
      p.userId,
      p.amount,
      WalletTransactionType.DEBIT,
      {
        paymentId: payment.id,
        refType: reference.type,
        refId,
      },
    );

    return payment;
  }

  async refundToWallet(
    tx: Tx,
    p: {
      userId: number;
      amount: number | string;
      rentalId?: number;
      purchaseId?: number;
    },
  ) {
    const references = [
      { id: p.rentalId, type: ReferenceType.RENTAL },
      { id: p.purchaseId, type: ReferenceType.PURCHASE },
    ].filter((ref) => ref.id !== undefined);

    if (references.length !== 1) {
      throw new BadRequestException(
        'Exactly one refund reference must be provided',
      );
    }

    const reference = references[0]!;
    const refId = reference.id!;

    const payment = await tx.payment.create({
      data: {
        userId: p.userId,
        amount: p.amount,
        type: 'REFUND',
        refType: reference.type,
        refId,
      },
    });

    await this.wallet.credit(
      tx,
      p.userId,
      p.amount,
      WalletTransactionType.CREDIT,
      {
        paymentId: payment.id,
        refType: reference.type,
        refId,
      },
    );

    return payment;
  }

  async topUp(_userId: number, _amount: number): Promise<never> {
    throw new ForbiddenException(
      'Wallet top-up is disabled until a verified payment provider is configured',
    );
  }
}
