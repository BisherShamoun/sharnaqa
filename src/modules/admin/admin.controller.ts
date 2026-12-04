import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service.js';
import {
  DashboardQueryDto,
  RecentActivityQueryDto,
} from './dto/dashboard-query.dto.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/guards.roles.js';
import { Roles } from '../../common/decoraters/Roles.decorater.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  /** Complete dashboard payload for the admin home page. */
  @Get('dashboard')
  getDashboard(@Query() query: DashboardQueryDto) {
    return this.adminService.getDashboard(query.days);
  }

  /** Daily user, subscription, purchase, rental and revenue series. */
  @Get('dashboard/analytics')
  getAnalytics(@Query() query: DashboardQueryDto) {
    return this.adminService.getAnalytics(query.days);
  }

  /** Current operational counts grouped by workflow status. */
  @Get('dashboard/operations')
  getOperations() {
    return this.adminService.getOperations();
  }

  /** Latest events across the main business entities. */
  @Get('dashboard/recent-activity')
  getRecentActivity(@Query() query: RecentActivityQueryDto) {
    return this.adminService.getRecentActivity(query.limit);
  }
}
