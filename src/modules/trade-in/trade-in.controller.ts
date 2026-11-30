import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { TradeInService } from './trade-in.service.js';
import { CreateTradeInDto } from './dto/create-trade-in.dto.js';

@Controller('trade-in')
export class TradeInController {
  constructor(private readonly service: TradeInService) {}
  @Post() create(@Body() dto: CreateTradeInDto) {
    return this.service.create(dto);
  }
  @Get() findAll() {
    return this.service.findAll();
  }
  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
