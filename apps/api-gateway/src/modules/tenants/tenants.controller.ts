// apps/api-gateway/src/modules/tenants/tenants.controller.ts
import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { TenantsService } from './tenants.service';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get('resolve')
  resolveHost(@Query('host') host: string) {
    return this.tenantsService.resolveStoreByHost(host);
  }

  @Post('stores')
  createStore(@Body() dto: any) {
    return this.tenantsService.createStorefront(dto);
  }
}
