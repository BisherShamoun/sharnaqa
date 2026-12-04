import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { CleaningRecordService } from './cleaning-record.service.js';
import { CreateCleaningRecordDto } from './dto/create-cleaning-record.dto.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/guards.roles.js';
import { Roles } from '../../common/decoraters/Roles.decorater.js';
import { UserRole } from '../../common/enums/index.js';

@Controller('cleaning-record')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class CleaningRecordController {
  constructor(private readonly service: CleaningRecordService) {}
  @Post() create(@Body() dto: CreateCleaningRecordDto) {
    return this.service.create(dto);
  }
  @Get() findAll() {
    return this.service.findAll();
  }
  @Patch(':id/complete') complete(@Param('id', ParseIntPipe) id: number) {
    return this.service.complete(id);
  }
  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
