import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ClothingItemService } from './clothing-item.service.js';
import { CreateClothingItemDto } from './dto/create-clothing-item.dto.js';

@Controller('clothing-item')
export class ClothingItemController {
  constructor(private readonly service: ClothingItemService) {}
  @Post() create(@Body() dto: CreateClothingItemDto) {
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
