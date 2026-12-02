import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
    Query,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { BoxesQueryDto } from './dto/boxes-query.dto.js';
import { BoxesService } from './boxes.service.js';
import { CreateBoxDto } from './dto/create-box.dto.js';
import { UpdateBoxItemsDto } from './dto/update-box.dto.js';
import { Roles } from '../common/decoraters/Roles.decorater.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/guards.roles.js';
import { CurrentUser } from '../common/decoraters/user.decorater.js';
import { enumRoles } from '../common/enums/enumRoles.js';

@Controller('boxes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BoxesController {
  constructor(
    private readonly boxesService: BoxesService,
  ) {}

  // Get all boxes belonging to the logged-in parent
  @Get()
@Roles(enumRoles.PARENT)
findAll(
  @CurrentUser('userId') userId: number,
  @Query() query: BoxesQueryDto,
) {
  return this.boxesService.findAll(userId, query);
}

  // Get a specific box
  @Get(':id')
  @Roles(enumRoles.PARENT)
  findOne(
    @CurrentUser('userId') userId: number,
    @Param('id', ParseIntPipe) boxId: number,
  ) {
    return this.boxesService.findOne(userId, boxId);
  }

  // Admin creates a new box
  @Post()
  @Roles(enumRoles.ADMIN)
  createBox(
    @Body() dto: CreateBoxDto,
  ) {
    return this.boxesService.createBox(dto);
  }

  // Parent updates box items before shipping
  @Patch(':id/items')
  @Roles(enumRoles.PARENT)
  updateItems(
    @CurrentUser('userId') userId: number,
    @Param('id', ParseIntPipe) boxId: number,
    @Body() dto: UpdateBoxItemsDto,
  ) {
    return this.boxesService.updateItems(
      userId,
      boxId,
      dto,
    );
  }

  // Parent confirms receipt
  @Post(':id/confirm-receipt')
  @Roles(enumRoles.PARENT)
  confirmReceipt(
    @CurrentUser('userId') userId: number,
    @Param('id', ParseIntPipe) boxId: number,
  ) {
    return this.boxesService.confirmReceipt(
      userId,
      boxId,
    );
  }
}
