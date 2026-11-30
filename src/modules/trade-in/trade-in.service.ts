import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTradeInDto } from './dto/create-trade-in.dto.js';
import { PrismaService } from '../../prisma/prismaService.js';
@Injectable()
export class TradeInService {
  constructor(private readonly prisma: PrismaService) {}
  async create(dto: CreateTradeInDto) {
    return this.prisma.tradeIn.create({ data: dto as any });
  }
  async findAll() {
    return this.prisma.tradeIn.findMany();
  }
  async findOne(id: number) {
    const record = await this.prisma.tradeIn.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('TradeIn not found');
    return record;
  }
  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.tradeIn.delete({ where: { id } });
    return { message: 'TradeIn deleted successfully' };
  }
}
