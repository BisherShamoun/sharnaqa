import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
  Query,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CreateSubscriptionDto } from './dto/create-subscription.dto.js';
import { SubscriptionsService } from './subscriptions.service.js';
import { AuthenticatedUser } from '../auth/jwt.strategy.js';
import { SubscriptionsQueryDto } from './dto/subscriptions-query.dto.js';
type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};

@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionsController {
  constructor(
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  @Get('plans')
  getPlans() {
    return this.subscriptionsService.getPlans();
  }

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateSubscriptionDto,
  ) {
    return this.subscriptionsService.create(
      request.user.userId,
      dto,
    );
  }
@Get()
findAll(
  @Req() request: AuthenticatedRequest,
  @Query() query: SubscriptionsQueryDto,
) {
  return this.subscriptionsService.findAll(
    request.user.userId,
    query,
  );
}

  @Get(':id')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.subscriptionsService.findOne(
      request.user.userId,
      id,
    );
  }

  @Patch(':id/pause')
  pause(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.subscriptionsService.pause(
      request.user.userId,
      id,
    );
  }

  @Patch(':id/resume')
  resume(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.subscriptionsService.resume(
      request.user.userId,
      id,
    );
  }

  @Patch(':id/cancel')
  cancel(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.subscriptionsService.cancel(
      request.user.userId,
      id,
    );
  }
}