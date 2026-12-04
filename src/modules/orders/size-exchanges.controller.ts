import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/guards.roles.js';
import { Roles } from '../../common/decoraters/Roles.decorater.js';
import { CurrentUser } from '../../common/decoraters/user.decorater.js';
import { UserRole } from '../../common/enums/index.js';
import { currentUserDto } from '../../user/dto/currentUserDto.js';
import { SizeExchangesService } from './size-exchanges.service.js';
import {
  CompleteSizeExchangeDto,
  CreateSizeExchangeDto,
  ExchangeQueryDto,
} from './dto/order.dto.js';

@Controller('orders/size-exchanges')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SizeExchangesController {
  constructor(private readonly service: SizeExchangesService) {}

  @Post()
  @Roles(UserRole.PARENT)
  create(
    @Body() dto: CreateSizeExchangeDto,
    @CurrentUser() user: currentUserDto,
  ) {
    return this.service.create(dto, user);
  }

  @Get('mine')
  @Roles(UserRole.PARENT)
  mine(@Query() query: ExchangeQueryDto, @CurrentUser() user: currentUserDto) {
    return this.service.findMine(user, query);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: ExchangeQueryDto) {
    return this.service.findAll(query);
  }

  @Patch(':id/approve')
  @Roles(UserRole.ADMIN)
  approve(@Param('id', ParseIntPipe) id: number) {
    return this.service.approve(id);
  }

  @Patch(':id/reject')
  @Roles(UserRole.ADMIN)
  reject(@Param('id', ParseIntPipe) id: number) {
    return this.service.reject(id);
  }

  @Patch(':id/complete')
  @Roles(UserRole.ADMIN)
  complete(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CompleteSizeExchangeDto,
  ) {
    return this.service.complete(id, dto);
  }
}
