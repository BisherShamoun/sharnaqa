import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { WalletService } from './wallet.service.js';
import { PaymentService } from './payment.service.js';
import { WalletQueryDto } from './dto/wallet-query.dto.js';
import { TopUpDto } from './dto/top-up.dto.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/guards.roles.js';
import { Roles } from '../../common/decoraters/Roles.decorater.js';
import { UserRole } from '../../common/enums/index.js';
import { CurrentUser } from '../../common/decoraters/user.decorater.js';
import { currentUserDto } from '../../user/dto/currentUserDto.js';

@Controller('wallet')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PARENT)
export class WalletController {
  constructor(
    private readonly wallet: WalletService,
    private readonly payments: PaymentService,
  ) {}

  @Get()
  getBalance(@CurrentUser() user: currentUserDto) {
    return this.wallet.getBalance(user.userId);
  }

  @Get('transactions')
  transactions(
    @CurrentUser() user: currentUserDto,
    @Query() query: WalletQueryDto,
  ) {
    return this.wallet.listTransactions(user.userId, query);
  }

  // Deliberately disabled: increasing a wallet balance must follow verified payment confirmation.
  @Post('top-up')
  topUp(@CurrentUser() user: currentUserDto, @Body() dto: TopUpDto) {
    return this.payments.topUp(user.userId, dto.amount);
  }
}
