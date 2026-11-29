import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateChildDto } from './dto/create-child.dto.js';
import { UpdateChildDto } from './dto/update-child.dto.js';

@Injectable()
export class ChildService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async create(
    userId: number,
    dto: CreateChildDto,
  ) {
    return this.prisma.child.create({
      data: {
        userId,
        name: dto.name,
        birthDate: new Date(dto.birthDate),
        height: dto.height,
        stylePrefs: dto.stylePrefs,
      },
    });
  }

  async findAll(userId: number) {
    return this.prisma.child.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(
    userId: number,
    childId: number,
  ) {
    const child =
      await this.prisma.child.findFirst({
        where: {
          id: childId,
          userId,
        },
      });

    if (!child) {
      throw new NotFoundException(
        'Child not found',
      );
    }

    return child;
  }

  async update(
    userId: number,
    childId: number,
    dto: UpdateChildDto,
  ) {
    await this.findOne(userId, childId);

    return this.prisma.child.update({
      where: {
        id: childId,
      },
      data: {
        ...(dto.name !== undefined && {
          name: dto.name,
        }),

        ...(dto.birthDate !== undefined && {
          birthDate: new Date(dto.birthDate),
        }),

        ...(dto.height !== undefined && {
          height: dto.height,
        }),

        ...(dto.stylePrefs !== undefined && {
          stylePrefs: dto.stylePrefs,
        }),
      },
    });
  }

  async remove(
    userId: number,
    childId: number,
  ) {
    await this.findOne(userId, childId);

    await this.prisma.child.delete({
      where: {
        id: childId,
      },
    });

    return {
      message: 'Child deleted successfully',
    };
  }
}