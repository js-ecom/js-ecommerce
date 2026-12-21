import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ComplianceService } from './compliance.service';

@Controller('compliance')
export class ComplianceController {
  constructor(private readonly complianceService: ComplianceService) {}

  @Post(':storeId/register-kyb')
  registerKyb(
    @Param('storeId') storeId: string,
    @Body() dto: any,
  ) {
    return this.complianceService.registerKyb(storeId, dto);
  }

  @Get(':storeId/status')
  getKybStatus(@Param('storeId') storeId: string) {
    return this.complianceService.getKybStatus(storeId);
  }

  @Post('webhook/callback')
  complianceWebhook(@Body() body: any) {
    return this.complianceService.handleComplianceWebhook(body);
  }
}
