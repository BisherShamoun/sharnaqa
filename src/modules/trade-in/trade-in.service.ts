import { Injectable, NotFoundException } from '@nestjs/common';
import { TradeInStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prismaService.js';
import { CreateTradeInDto } from './dto/create-trade-in.dto.js';

@Injectable()
export class TradeInService {
  constructor(private readonly prisma: PrismaService) {}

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

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.tradeIn.delete({ where: { id } });
    return { message: 'Trade-in deleted successfully' };
  }
}
