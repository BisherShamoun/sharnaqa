import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { UsersController } from './user.controller.js';
import { UsersService } from './user.service.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],

  controllers: [
    UsersController,
  ],

  providers: [
    UsersService,
  ],
})
export class UsersModule {}