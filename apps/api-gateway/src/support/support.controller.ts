import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common';
import { prisma } from '@jsecommerce/database';

@Controller('support')
export class SupportController {
  @Get('orders')
  async getOrders(@Query('storeId') storeId?: string, @Query('userId') userId?: string) {
    const where: Record<string, any> = {};
    if (storeId) where.storeId = storeId;
    if (userId) where.userId = userId;
    return prisma.order.findMany({ where });
  }

  @Get('tickets')
  async getTickets(@Query('status') status?: string) {
    const where = status ? { status } : {};
    return prisma.customerTicket.findMany({ where });
  }

  @Post('tickets')
  async createTicket(@Body() body: { orderId?: string; userId?: string; email: string; subject: string; message: string }) {
    return prisma.customerTicket.create({ data: body });
  }

  @Patch('tickets/:id')
  async updateTicket(@Param('id') id: string, @Body() body: { status: string; resolutionNote?: string }) {
    return prisma.customerTicket.update({ where: { id }, data: body });
  }
}
