import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prismaService.js';
import { CreateCleaningRecordDto } from './dto/create-cleaning-record.dto.js';

@Injectable()
export class CleaningRecordService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCleaningRecordDto) {
    return this.prisma.cleaningRecord.create({
      data: dto as any,
    });
  }
  async findAll() {
    return this.prisma.cleaningRecord.findMany();
  }
  async findOne(id: number) {
    const record = await this.prisma.cleaningRecord.findUnique({
      where: { id },
    });
    if (!record) throw new NotFoundException('CleaningRecord not found');
    return record;
  }
  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.cleaningRecord.delete({ where: { id } });

    return { message: 'CleaningRecord deleted successfully' };
  }
}
