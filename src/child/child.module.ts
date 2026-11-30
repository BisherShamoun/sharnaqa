import { Module } from '@nestjs/common';
import { ChildController } from './child.controller.js';
import { ChildService } from './child.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],

  controllers: [
    ChildController,
  ],

  providers: [
    ChildService,
  ],
})
export class ChildModule {}