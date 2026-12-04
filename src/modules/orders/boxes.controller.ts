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
import { BoxesService } from './boxes.service.js';
import { BoxQueryDto, PrepareBoxDto } from './dto/order.dto.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/guards.roles.js';
import { Roles } from '../../common/decoraters/Roles.decorater.js';
import { UserRole } from '../../common/enums/index.js';
import { CurrentUser } from '../../common/decoraters/user.decorater.js';
import { currentUserDto } from '../../user/dto/currentUserDto.js';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BoxesController {
  constructor(private readonly service: BoxesService) {}

  @Post('subscriptions/:id/boxes')
  @Roles(UserRole.ADMIN)
  prepare(@Param('id', ParseIntPipe) id: number, @Body() dto: PrepareBoxDto) {
    return this.service.prepare(id, dto);
  }

  @Get('boxes/mine')
  @Roles(UserRole.PARENT)
  mine(@Query() query: BoxQueryDto, @CurrentUser() user: currentUserDto) {
    return this.service.findMine(user, query);
  }

  @Get('boxes')
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: BoxQueryDto) {
    return this.service.findAll(query);
  }

  @Get('boxes/:id')
  @Roles(UserRole.PARENT, UserRole.ADMIN)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: currentUserDto,
  ) {
    return this.service.findOne(id, user);
  }

  @Patch('boxes/:id/ship')
  @Roles(UserRole.ADMIN)
  ship(@Param('id', ParseIntPipe) id: number) {
    return this.service.ship(id);
  }

  @Patch('boxes/:id/deliver')
  @Roles(UserRole.ADMIN)
  deliver(@Param('id', ParseIntPipe) id: number) {
    return this.service.deliver(id);
  }

  @Patch('boxes/:id/return')
  @Roles(UserRole.ADMIN)
  receiveReturn(@Param('id', ParseIntPipe) id: number) {
    return this.service.receiveReturn(id);
  }
}
