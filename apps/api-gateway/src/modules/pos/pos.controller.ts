import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { PosService } from './pos.service';
import { SyncOrderDto } from './pos.dto';

@Controller('pos')
export class PosController {
  constructor(private readonly posService: PosService) {}

  @Post('sync-order')
  @HttpCode(HttpStatus.OK)
  async syncOrder(@Body() dto: SyncOrderDto) {
    return this.posService.reconcileOfflineOrder(dto);
  }
}
