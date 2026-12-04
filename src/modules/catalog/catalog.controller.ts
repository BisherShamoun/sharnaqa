import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CatalogService } from './catalog.service.js';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto.js';
import { BrowseItemsDto } from '../clothing-item/dto/browse-items.dto.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/guards.roles.js';
import { Roles } from '../../common/decoraters/Roles.decorater.js';
import { UserRole } from '../../common/enums/index.js';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly service: CatalogService) {}

  // public
  @Get('plans')
  plans() {
    return this.service.listPlans();
  }

  @Get('items')
  items(@Query() query: BrowseItemsDto) {
    return this.service.browseItems(query);
  }

  // admin
  @Post('plans')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  createPlan(@Body() dto: CreatePlanDto) {
    return this.service.createPlan(dto);
  }

  @Patch('plans/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updatePlan(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.service.updatePlan(id, dto);
  }

  @Delete('plans/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  deactivate(@Param('id', ParseIntPipe) id: number) {
    return this.service.deactivatePlan(id);
  }
}
