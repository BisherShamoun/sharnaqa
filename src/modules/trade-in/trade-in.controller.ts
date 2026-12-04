import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { TradeInService } from './trade-in.service.js';
import { CreateTradeInDto } from './dto/create-trade-in.dto.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/guards.roles.js';
import { Roles } from '../../common/decoraters/Roles.decorater.js';
import { CurrentUser } from '../../common/decoraters/user.decorater.js';
import { UserRole } from '../../common/enums/index.js';
import { currentUserDto } from '../../user/dto/currentUserDto.js';
import { ReviewTradeInDto } from './dto/review-trade-in.dto.js';

@Controller('trade-in')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TradeInController {
  constructor(private readonly service: TradeInService) {}

  @Post()
  @Roles(UserRole.PARENT)
  create(@Body() dto: CreateTradeInDto, @CurrentUser() user: currentUserDto) {
    return this.service.create(user.userId, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id/approve')
  @Roles(UserRole.ADMIN)
  approve(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewTradeInDto,
  ) {
    return this.service.approve(id, dto);
  }

  @Patch(':id/reject')
  @Roles(UserRole.ADMIN)
  reject(@Param('id', ParseIntPipe) id: number) {
    return this.service.reject(id);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
