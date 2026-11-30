import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateClothingItemDto } from './dto/create-clothing-item.dto.js';
import { PrismaService } from '../../prisma/prismaService.js';

@Injectable()
export class ClothingItemService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateClothingItemDto) {
    return this.prisma.clothingItem.create({ data: dto as any });
  }
  async findAll() {
    return this.prisma.clothingItem.findMany();
  }
  async findOne(id: number) {
    const record = await this.prisma.clothingItem.findUnique({ where: { id } });
    if (!record) throw new NotFoundException('ClothingItem not found');
    return record;
  }
  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.clothingItem.delete({ where: { id } });
    return { message: 'ClothingItem deleted successfully' };
  }
}
