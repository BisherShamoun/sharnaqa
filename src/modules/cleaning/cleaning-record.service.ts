import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CleaningStatus,
  ClothingStatus,
} from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prismaService.js';
import { CreateCleaningRecordDto } from './dto/create-cleaning-record.dto.js';

@Injectable()
export class CleaningRecordService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCleaningRecordDto) {
    const item = await this.prisma.clothingItem.findUnique({
      where: { id: dto.clothingItemId },
    });
    if (!item) throw new NotFoundException('Clothing item not found');
    return this.prisma.cleaningRecord.create({
      data: {
        clothingItemId: dto.clothingItemId,
        method: dto.method,
        ...(dto.cleanedAt && { cleanedAt: dto.cleanedAt }),
        ...(dto.status && { status: dto.status }),
      },
    });
  }

  findAll() {
    return this.prisma.cleaningRecord.findMany({
      include: { clothingItem: true },
      orderBy: { id: 'desc' },
    });
  }

  complete(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const record = await tx.cleaningRecord.findUnique({ where: { id } });
      if (!record) throw new NotFoundException('Cleaning record not found');
      if (record.status !== CleaningStatus.IN_PROGRESS) {
        throw new ConflictException(
          'Only in-progress cleaning records can be completed',
        );
      }

      const moved = await tx.clothingItem.updateMany({
        where: { id: record.clothingItemId, status: ClothingStatus.CLEANING },
        data: { status: ClothingStatus.AVAILABLE },
      });
      if (moved.count !== 1) {
        throw new ConflictException(
          'Clothing item is not in the cleaning state',
        );
      }

      await tx.cleaningRecord.update({
        where: { id },
        data: { status: CleaningStatus.COMPLETED, cleanedAt: new Date() },
      });

      return { message: 'Cleaning completed; item is available again' };
    });
  }

  async findOne(id: number) {
    const record = await this.prisma.cleaningRecord.findUnique({
      where: { id },
    });
    if (!record) throw new NotFoundException('Cleaning record not found');
    return record;
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.cleaningRecord.delete({ where: { id } });
    return { message: 'Cleaning record deleted successfully' };
  }
}
