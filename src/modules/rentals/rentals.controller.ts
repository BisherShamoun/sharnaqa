// import {
//   Body,
//   Controller,
//   Get,
//   Param,
//   ParseIntPipe,
//   Patch,
//   Post,
//   Query,
//   UseGuards,
// } from '@nestjs/common';
// import { RentalsService } from './rentals.service.js';
// import { CreateRentalDto, RentalQueryDto } from './dto/rental.dto.js';
// import { CurrentUser } from '../../common/decoraters/user.decorater.js';
// import { currentUserDto } from '../../user/dto/currentUserDto.js';

// @Controller('rentals')
// // @UseGuards(JwtAuthGuard, RolesGuard)
// export class RentalsController {
//   constructor(private readonly service: RentalsService) {}

//   @Post()
//   // @Roles(UserRole.PARENT)
//   create(@Body() dto: CreateRentalDto, @CurrentUser() user: currentUserDto) {
//     return this.service.create(dto, user);
//   }

//   @Get('mine')
//   // @Roles(UserRole.PARENT)
//   mine(@Query() query: RentalQueryDto, @CurrentUser() user: currentUserDto) {
//     return this.service.findMine(user, query);
//   }

//   @Get()
//   // @Roles(UserRole.ADMIN, UserRole.STAFF)
//   findAll(@Query() query: RentalQueryDto) {
//     return this.service.findAll(query);
//   }

//   @Patch(':id/cancel')
//   // @Roles(UserRole.PARENT, UserRole.STAFF, UserRole.ADMIN)
//   cancel(
//     @Param('id', ParseIntPipe) id: number,
//     @CurrentUser() user: currentUserDto,
//   ) {
//     return this.service.cancel(id, user);
//   }

//   @Patch(':id/activate')
//   // @Roles(UserRole.ADMIN, UserRole.STAFF)
//   activate(@Param('id', ParseIntPipe) id: number) {
//     return this.service.activate(id);
//   }

//   @Patch(':id/return')
//   // @Roles(UserRole.ADMIN, UserRole.STAFF)
//   returnRental(@Param('id', ParseIntPipe) id: number) {
//     return this.service.returnRental(id);
//   }
// }
