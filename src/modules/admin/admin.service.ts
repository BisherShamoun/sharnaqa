import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prismaService.js';
import {
  CleaningStatus,
  PickupRequestStatus,
  RentalStatus,
  SizeExchangeStatus,
  SubscriptionStatus,
  TradeInStatus,
} from '../../generated/prisma/enums.js';

const DAY_MS = 24 * 60 * 60 * 1000;

type Activity = {
  id: string;
  type: string;
  title: string;
  description: string;
  status: string;
  occurredAt: Date;
};

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(days = 30) {
    const now = new Date();
    const from = this.startOfDay(new Date(now.getTime() - (days - 1) * DAY_MS));
    const previousFrom = new Date(from.getTime() - days * DAY_MS);

    const [
      users,
      newUsers,
      previousUsers,
      children,
      activeSubscriptions,
      newSubscriptions,
      previousSubscriptions,
      activePlans,
      boxes,
      clothingItems,
      cleaningInProgress,
      activeRentals,
      overdueRentals,
      purchases,
      tradeIns,
      pendingExchanges,
      pendingPickups,
      walletTotal,
      revenue,
      refunds,
      previousRevenue,
      previousRefunds,
      recentActivity,
      analytics,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { createdAt: { gte: from, lte: now } } }),
      this.prisma.user.count({
        where: { createdAt: { gte: previousFrom, lt: from } },
      }),
      this.prisma.child.count(),
      this.prisma.subscription.count({
        where: { status: SubscriptionStatus.ACTIVE },
      }),
      this.prisma.subscription.count({
        where: { createdAt: { gte: from, lte: now } },
      }),
      this.prisma.subscription.count({
        where: { createdAt: { gte: previousFrom, lt: from } },
      }),
      this.prisma.subscriptionPlan.count({ where: { isActive: true } }),
      this.prisma.clothingBox
        .groupBy({ by: ['status'], _count: { _all: true } })
        .then((rows) => this.normalizeGroups(rows)),
      this.prisma.clothingItem
        .groupBy({ by: ['status'], _count: { _all: true } })
        .then((rows) => this.normalizeGroups(rows)),
      this.prisma.cleaningRecord.count({
        where: { status: CleaningStatus.IN_PROGRESS },
      }),
      this.prisma.rental.count({ where: { status: RentalStatus.ACTIVE } }),
      this.prisma.rental.count({ where: { status: RentalStatus.OVERDUE } }),
      this.prisma.purchase
        .groupBy({ by: ['status'], _count: { _all: true } })
        .then((rows) => this.normalizeGroups(rows)),
      this.prisma.tradeIn
        .groupBy({ by: ['status'], _count: { _all: true } })
        .then((rows) => this.normalizeGroups(rows)),
      this.prisma.sizeExchange.count({
        where: { status: SizeExchangeStatus.PENDING },
      }),
      this.prisma.pickupRequest.count({
        where: { status: PickupRequestStatus.PENDING },
      }),
      this.prisma.user.aggregate({ _sum: { walletBalance: true } }),
      this.prisma.payment.aggregate({
        where: { paidAt: { gte: from, lte: now }, type: { not: 'REFUND' } },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.payment.aggregate({
        where: { paidAt: { gte: from, lte: now }, type: 'REFUND' },
        _sum: { amount: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          paidAt: { gte: previousFrom, lt: from },
          type: { not: 'REFUND' },
        },
        _sum: { amount: true },
      }),
      this.prisma.payment.aggregate({
        where: { paidAt: { gte: previousFrom, lt: from }, type: 'REFUND' },
        _sum: { amount: true },
      }),
      this.getRecentActivity(10),
      this.buildAnalytics(days, from, now),
    ]);

    return {
      generatedAt: now.toISOString(),
      period: { days, from: from.toISOString(), to: now.toISOString() },
      overview: {
        users: {
          total: users,
          newInPeriod: newUsers,
          previousPeriod: previousUsers,
        },
        children: { total: children },
        subscriptions: {
          active: activeSubscriptions,
          newInPeriod: newSubscriptions,
          previousPeriod: previousSubscriptions,
        },
        plans: { active: activePlans },
        inventory: {
          total: this.sumCounts(clothingItems),
          byStatus: clothingItems,
          cleaningInProgress,
        },
        boxes: { total: this.sumCounts(boxes), byStatus: boxes },
        rentals: { active: activeRentals, overdue: overdueRentals },
        purchases: { total: this.sumCounts(purchases), byStatus: purchases },
        tradeIns: { total: this.sumCounts(tradeIns), byStatus: tradeIns },
        pendingSizeExchanges: pendingExchanges,
        pendingPickupRequests: pendingPickups,
        wallet: {
          totalCustomerBalance: this.toNumber(walletTotal._sum.walletBalance),
        },
        revenue: {
          currentPeriod:
            this.toNumber(revenue._sum.amount) -
            this.toNumber(refunds._sum.amount),
          previousPeriod:
            this.toNumber(previousRevenue._sum.amount) -
            this.toNumber(previousRefunds._sum.amount),
          paymentsCount: revenue._count._all,
        },
      },
      analytics,
      recentActivity,
      alerts: this.buildAlerts({
        overdueRentals,
        cleaningInProgress,
        pendingPickups,
        pendingExchanges,
        pendingTradeIns:
          tradeIns.find((item) => item.status === TradeInStatus.PENDING)
            ?.count ?? 0,
      }),
    };
  }

  async getAnalytics(days = 30) {
    const now = new Date();
    const from = this.startOfDay(new Date(now.getTime() - (days - 1) * DAY_MS));
    return this.buildAnalytics(days, from, now);
  }

  async getOperations() {
    const [
      boxes,
      clothingItems,
      rentals,
      purchases,
      tradeIns,
      cleaning,
      pickups,
      exchanges,
      subscriptions,
    ] = await Promise.all([
      this.prisma.clothingBox.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.clothingItem.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.rental.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.purchase.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.tradeIn.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.cleaningRecord.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.pickupRequest.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.sizeExchange.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.subscription.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    return {
      boxes: this.normalizeGroups(boxes),
      inventory: this.normalizeGroups(clothingItems),
      rentals: this.normalizeGroups(rentals),
      purchases: this.normalizeGroups(purchases),
      tradeIns: this.normalizeGroups(tradeIns),
      cleaning: this.normalizeGroups(cleaning),
      pickupRequests: this.normalizeGroups(pickups),
      sizeExchanges: this.normalizeGroups(exchanges),
      subscriptions: this.normalizeGroups(subscriptions),
    };
  }

  async getRecentActivity(limit = 20) {
    const [
      users,
      subscriptions,
      purchases,
      rentals,
      tradeIns,
      boxes,
      exchanges,
      pickups,
    ] = await Promise.all([
      this.prisma.user.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, createdAt: true },
      }),
      this.prisma.subscription.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          createdAt: true,
          user: { select: { name: true } },
        },
      }),
      this.prisma.purchase.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          price: true,
          createdAt: true,
          user: { select: { name: true } },
        },
      }),
      this.prisma.rental.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          price: true,
          createdAt: true,
          user: { select: { name: true } },
        },
      }),
      this.prisma.tradeIn.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          creditValue: true,
          createdAt: true,
          user: { select: { name: true } },
        },
      }),
      this.prisma.clothingBox.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: { id: true, status: true, createdAt: true },
      }),
      this.prisma.sizeExchange.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: { id: true, status: true, createdAt: true },
      }),
      this.prisma.pickupRequest.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: { id: true, status: true, createdAt: true },
      }),
    ]);

    const activities: Activity[] = [
      ...users.map((item) => ({
        id: `user-${item.id}`,
        type: 'USER_REGISTERED',
        title: 'New user registered',
        description: item.name,
        status: 'COMPLETED',
        occurredAt: item.createdAt,
      })),
      ...subscriptions.map((item) => ({
        id: `subscription-${item.id}`,
        type: 'SUBSCRIPTION_CREATED',
        title: 'Subscription created',
        description: `Subscription #${item.id} · ${item.user.name}`,
        status: item.status,
        occurredAt: item.createdAt,
      })),
      ...purchases.map((item) => ({
        id: `purchase-${item.id}`,
        type: 'PURCHASE_CREATED',
        title: 'Purchase created',
        description: `Purchase #${item.id} · ${item.user.name} · ${this.toNumber(item.price)}`,
        status: item.status,
        occurredAt: item.createdAt,
      })),
      ...rentals.map((item) => ({
        id: `rental-${item.id}`,
        type: 'RENTAL_CREATED',
        title: 'Rental created',
        description: `Rental #${item.id} · ${item.user.name} · ${this.toNumber(item.price)}`,
        status: item.status,
        occurredAt: item.createdAt,
      })),
      ...tradeIns.map((item) => ({
        id: `trade-in-${item.id}`,
        type: 'TRADE_IN_CREATED',
        title: 'Trade-in submitted',
        description: `Trade-in #${item.id} · ${item.user.name} · ${this.toNumber(item.creditValue)}`,
        status: item.status,
        occurredAt: item.createdAt,
      })),
      ...boxes.map((item) => ({
        id: `box-${item.id}`,
        type: 'BOX_CREATED',
        title: 'Clothing box created',
        description: `Box #${item.id}`,
        status: item.status,
        occurredAt: item.createdAt,
      })),
      ...exchanges.map((item) => ({
        id: `exchange-${item.id}`,
        type: 'SIZE_EXCHANGE_CREATED',
        title: 'Size exchange requested',
        description: `Exchange #${item.id}`,
        status: item.status,
        occurredAt: item.createdAt,
      })),
      ...pickups.map((item) => ({
        id: `pickup-${item.id}`,
        type: 'PICKUP_REQUESTED',
        title: 'Pickup requested',
        description: `Pickup request #${item.id}`,
        status: item.status,
        occurredAt: item.createdAt,
      })),
    ];

    return activities
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())
      .slice(0, limit)
      .map((item) => ({ ...item, occurredAt: item.occurredAt.toISOString() }));
  }

  private async buildAnalytics(days: number, from: Date, to: Date) {
    const [users, subscriptions, purchases, rentals, payments] =
      await Promise.all([
        this.prisma.user.findMany({
          where: { createdAt: { gte: from, lte: to } },
          select: { createdAt: true },
        }),
        this.prisma.subscription.findMany({
          where: { createdAt: { gte: from, lte: to } },
          select: { createdAt: true },
        }),
        this.prisma.purchase.findMany({
          where: { createdAt: { gte: from, lte: to } },
          select: { createdAt: true },
        }),
        this.prisma.rental.findMany({
          where: { createdAt: { gte: from, lte: to } },
          select: { createdAt: true },
        }),
        this.prisma.payment.findMany({
          where: { paidAt: { gte: from, lte: to } },
          select: { paidAt: true, amount: true, type: true },
        }),
      ]);

    const buckets = Array.from({ length: days }, (_, index) => {
      const date = new Date(from.getTime() + index * DAY_MS);
      return {
        date: date.toISOString().slice(0, 10),
        users: 0,
        subscriptions: 0,
        purchases: 0,
        rentals: 0,
        revenue: 0,
      };
    });
    const byDate = new Map(buckets.map((bucket) => [bucket.date, bucket]));

    for (const item of users) this.increment(byDate, item.createdAt, 'users');
    for (const item of subscriptions)
      this.increment(byDate, item.createdAt, 'subscriptions');
    for (const item of purchases)
      this.increment(byDate, item.createdAt, 'purchases');
    for (const item of rentals)
      this.increment(byDate, item.createdAt, 'rentals');
    for (const item of payments) {
      const amount =
        this.toNumber(item.amount) * (item.type === 'REFUND' ? -1 : 1);
      this.increment(byDate, item.paidAt, 'revenue', amount);
    }

    return { daily: buckets };
  }

  private increment(
    buckets: Map<
      string,
      {
        users: number;
        subscriptions: number;
        purchases: number;
        rentals: number;
        revenue: number;
      }
    >,
    date: Date,
    key: 'users' | 'subscriptions' | 'purchases' | 'rentals' | 'revenue',
    amount = 1,
  ) {
    const bucket = buckets.get(
      this.startOfDay(date).toISOString().slice(0, 10),
    );
    if (bucket) bucket[key] += amount;
  }

  private normalizeGroups(
    groups: Array<{ status: string; _count: { _all: number } }>,
  ) {
    return groups.map((group) => ({
      status: group.status,
      count: group._count._all,
    }));
  }

  private sumCounts(groups: Array<{ status: string; count: number }>) {
    return groups.reduce((total, item) => total + item.count, 0);
  }

  private toNumber(value: unknown): number {
    return value == null ? 0 : Number(value);
  }

  private startOfDay(date: Date) {
    return new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
  }

  private buildAlerts(input: {
    overdueRentals: number;
    cleaningInProgress: number;
    pendingPickups: number;
    pendingExchanges: number;
    pendingTradeIns: number;
  }) {
    const alerts: Array<{
      code: string;
      severity: 'warning' | 'info';
      count: number;
      message: string;
    }> = [];
    if (input.overdueRentals > 0)
      alerts.push({
        code: 'OVERDUE_RENTALS',
        severity: 'warning',
        count: input.overdueRentals,
        message: 'Rentals are overdue and require follow-up.',
      });
    if (input.pendingPickups > 0)
      alerts.push({
        code: 'PENDING_PICKUPS',
        severity: 'info',
        count: input.pendingPickups,
        message: 'Pickup requests are waiting to be processed.',
      });
    if (input.pendingExchanges > 0)
      alerts.push({
        code: 'PENDING_EXCHANGES',
        severity: 'info',
        count: input.pendingExchanges,
        message: 'Size exchange requests are waiting for review.',
      });
    if (input.pendingTradeIns > 0)
      alerts.push({
        code: 'PENDING_TRADE_INS',
        severity: 'info',
        count: input.pendingTradeIns,
        message: 'Trade-in requests are waiting for review.',
      });
    if (input.cleaningInProgress > 0)
      alerts.push({
        code: 'CLEANING_IN_PROGRESS',
        severity: 'info',
        count: input.cleaningInProgress,
        message: 'Clothing items are currently being cleaned.',
      });
    return alerts;
  }
}
