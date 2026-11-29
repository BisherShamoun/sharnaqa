import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // GET CURRENT USER PROFILE
  async getMe(userId: number) {
    const user =
      await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          walletBalance: true,
          createdAt: true,
          updatedAt: true,
        },
      });

    if (!user) {
      throw new NotFoundException(
        'User not found',
      );
    }

    return user;
  }

  // UPDATE CURRENT USER PROFILE
  async updateMe(
    userId: number,
    dto: UpdateUserDto,
  ) {
    const user =
      await this.prisma.user.findUnique({
        where: { id: userId },
      });

    if (!user) {
      throw new NotFoundException(
        'User not found',
      );
    }

    const updatedUser =
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          ...(dto.name !== undefined && {
            name: dto.name,
          }),

          ...(dto.phone !== undefined && {
            phone: dto.phone,
          }),

          ...(dto.address !== undefined && {
            address: dto.address,
          }),
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          walletBalance: true,
          createdAt: true,
          updatedAt: true,
        },
      });

    return updatedUser;
  }

  // CHANGE PASSWORD
  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ) {
    const user =
      await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          password: true,
        },
      });

    if (!user) {
      throw new NotFoundException(
        'User not found',
      );
    }

    const isCurrentPasswordValid =
      await bcrypt.compare(
        dto.currentPassword,
        user.password,
      );

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException(
        'Current password is incorrect',
      );
    }

    const hashedPassword =
      await bcrypt.hash(
        dto.newPassword,
        12,
      );

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
      },
    });

    return {
      message: 'Password changed successfully',
    };
  }

  // GET CURRENT WALLET BALANCE
  async getWalletBalance(userId: number) {
    const user =
      await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          walletBalance: true,
        },
      });

    if (!user) {
      throw new NotFoundException(
        'User not found',
      );
    }

    return {
      walletBalance: user.walletBalance,
    };
  }
}