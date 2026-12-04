import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/guards.roles.js';
import { Roles } from '../../common/decoraters/Roles.decorater.js';
import { CurrentUser } from '../../common/decoraters/user.decorater.js';
import { UserRole } from '../../common/enums/index.js';
import { currentUserDto } from '../../user/dto/currentUserDto.js';
import { PurchasesService } from './purchases.service.js';
import { CreatePurchaseDto, PurchaseQueryDto } from './dto/order.dto.js';

@Controller('orders/purchases')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PurchasesController {
  constructor(private readonly service: PurchasesService) {}

  @Post()
  @Roles(UserRole.PARENT)
  create(@Body() dto: CreatePurchaseDto, @CurrentUser() user: currentUserDto) {
    return this.service.create(dto, user);
  }

  @Get('mine')
  @Roles(UserRole.PARENT)
  mine(@Query() query: PurchaseQueryDto, @CurrentUser() user: currentUserDto) {
    return this.service.findMine(user, query);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: PurchaseQueryDto) {
    return this.service.findAll(query);
  }
}
