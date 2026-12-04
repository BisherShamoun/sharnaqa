import { AuthModule } from '../../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service.js';
import { PaymentService } from './payment.service.js';
import { WalletController } from './wallet.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [WalletController],
  providers: [WalletService, PaymentService],
  exports: [WalletService, PaymentService],
})
export class CreditsModule {}
