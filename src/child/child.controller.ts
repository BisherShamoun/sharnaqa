import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ChildService } from './child.service.js';
import { CreateChildDto } from './dto/create-child.dto.js';
import { UpdateChildDto } from './dto/update-child.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuthenticatedUser } from '../auth/jwt.strategy.js';

type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};

@Controller('children')
@UseGuards(JwtAuthGuard)
export class ChildController {
  constructor(
    private readonly childService: ChildService,
  ) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateChildDto,
  ) {
    return this.childService.create(
      request.user.userId,
      dto,
    );
  }

  @Get()
  findAll(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.childService.findAll(
      request.user.userId,
    );
  }

  @Get(':id')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) childId: number,
  ) {
    return this.childService.findOne(
      request.user.userId,
      childId,
    );
  }

  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) childId: number,
    @Body() dto: UpdateChildDto,
  ) {
    return this.childService.update(
      request.user.userId,
      childId,
      dto,
    );
  }

  @Delete(':id')
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) childId: number,
  ) {
    return this.childService.remove(
      request.user.userId,
      childId,
    );
  }
}