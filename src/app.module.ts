import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import {
  ConfigModule,
} from '@nestjs/config';

import { PrismaModule } from './prisma/prisma.module.js';

import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './user/user.module.js';
import { ChildModule } from './child/child.module.js';

export const {
  ObserveModule,
  ObserveInstrument,
} = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,

    ObserveModule.forRoot({
      appKey: 'YOUR_APP_KEY',
      appSecret: 'YOUR_APP_SECRET',
      serviceId: 'sharnaqa',
    }),

    AuthModule,
    UsersModule,
    ChildModule,
  ],
})
export class AppModule {}