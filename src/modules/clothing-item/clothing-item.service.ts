import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prismaService.js';
import { CreateClothingItemDto } from './dto/create-clothing-item.dto.js';

@Injectable()
export class ClothingItemService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateClothingItemDto) {
    const data: Prisma.ClothingItemCreateInput = {
      name: dto.name,
      category: dto.category,
      size: dto.size,
      condition: dto.condition,
      salePrice: dto.salePrice,
      rentPrice: dto.rentPrice,
      ...(dto.status && { status: dto.status }),
      ...(dto.sourceTradeInId && {
        sourceTradeIn: { connect: { id: dto.sourceTradeInId } },
      }),
    };
    return this.prisma.clothingItem.create({ data });
  }

  findAll() {
    return this.prisma.clothingItem.findMany({ orderBy: { id: 'desc' } });
  }

  async findOne(id: number) {
    const record = await this.prisma.clothingItem.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('Clothing item not found');
    return record;
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.clothingItem.delete({ where: { id } });
    return { message: 'Clothing item deleted successfully' };
  }
}
