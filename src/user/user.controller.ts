import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuthenticatedUser } from '../auth/jwt.strategy.js';
import { UsersService } from './user.service.js';
type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  // GET /api/users/me
  @Get('me')
  getMe(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.getMe(
      request.user.userId,
    );
  }

  // PATCH /api/users/me
  @Patch('me')
  updateMe(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateMe(
      request.user.userId,
      dto,
    );
  }

  // PATCH /api/users/me/password
  @Patch('me/password')
  changePassword(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(
      request.user.userId,
      dto,
    );
  }

  // GET /api/users/me/wallet
  @Get('me/wallet')
  getWalletBalance(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.getWalletBalance(
      request.user.userId,
    );
  }
}