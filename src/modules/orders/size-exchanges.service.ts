import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prismaService.js';
import { Prisma } from '../../generated/prisma/client.js';
import { BoxStatus, SizeExchangeStatus } from '../../generated/prisma/enums.js';
import { paginationMeta } from '../../common/utils/pagination.js';
import { currentUserDto } from '../../user/dto/currentUserDto.js';
import {
  CompleteSizeExchangeDto,
  CreateSizeExchangeDto,
  ExchangeQueryDto,
} from './dto/order.dto.js';

const OPEN = [SizeExchangeStatus.PENDING, SizeExchangeStatus.APPROVED];

@Injectable()
export class SizeExchangesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSizeExchangeDto, user: currentUserDto) {
    const box = await this.prisma.clothingBox.findFirst({
      where: { id: dto.oldBoxId, subscription: { userId: user.userId } },
      select: { id: true, status: true, subscriptionId: true },
    });
    if (!box) throw new NotFoundException('Box not found');
    if (box.status !== BoxStatus.DELIVERED) {
      throw new ConflictException('Only a delivered box can be exchanged');
    }

    const open = await this.prisma.sizeExchange.findFirst({
      where: { oldBoxId: box.id, status: { in: OPEN } },
      select: { id: true },
    });
    if (open)
      throw new ConflictException('An exchange is already open for this box');

    return this.prisma.sizeExchange.create({
      data: {
        subscriptionId: box.subscriptionId,
        oldBoxId: box.id,
        reason: dto.reason,
      },
    });
  }

  approve(id: number) {
    return this.transition(
      id,
      SizeExchangeStatus.PENDING,
      SizeExchangeStatus.APPROVED,
    );
  }

  reject(id: number) {
    return this.transition(
      id,
      SizeExchangeStatus.PENDING,
      SizeExchangeStatus.REJECTED,
    );
  }

  // Staff link the replacement box (already prepared) and close the exchange.
  complete(id: number, dto: CompleteSizeExchangeDto) {
    return this.prisma.$transaction(async (tx) => {
      const exchange = await tx.sizeExchange.findUnique({ where: { id } });
      if (!exchange) throw new NotFoundException('Exchange not found');

      if (dto.newBoxId === exchange.oldBoxId) {
        throw new ConflictException(
          'The new box must be different from the old one',
        );
      }
      const newBox = await tx.clothingBox.findFirst({
        where: { id: dto.newBoxId, subscriptionId: exchange.subscriptionId },
        select: { id: true },
      });
      if (!newBox)
        throw new NotFoundException('New box not found for this subscription');

      const claimed = await tx.sizeExchange.updateMany({
        where: { id, status: SizeExchangeStatus.APPROVED },
        data: { status: SizeExchangeStatus.COMPLETED, newBoxId: newBox.id },
      });
      if (claimed.count === 0)
        throw new ConflictException('Exchange must be approved first');

      return { message: 'Exchange completed', newBoxId: newBox.id };
    });
  }

  findMine(user: currentUserDto, query: ExchangeQueryDto) {
    return this.paginate({ subscription: { userId: user.userId } }, query);
  }

  findAll(query: ExchangeQueryDto) {
    return this.paginate({}, query);
  }

  private async transition(
    id: number,
    from: SizeExchangeStatus,
    to: SizeExchangeStatus,
  ) {
    const res = await this.prisma.sizeExchange.updateMany({
      where: { id, status: from },
      data: { status: to },
    });
    if (res.count === 0) {
      const exists = await this.prisma.sizeExchange.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!exists) throw new NotFoundException('Exchange not found');
      throw new ConflictException(`Exchange must be ${from}`);
    }
    return { message: `Exchange ${to.toLowerCase()}` };
  }

  private async paginate(
    base: Prisma.SizeExchangeWhereInput,
    query: ExchangeQueryDto,
  ) {
    const { page = 1, limit = 10, status } = query;
    const where: Prisma.SizeExchangeWhereInput = {
      ...base,
      ...(status && { status }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.sizeExchange.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'desc' },
      }),
      this.prisma.sizeExchange.count({ where }),
    ]);

    return { data, meta: paginationMeta(total, page, limit) };
  }
}
