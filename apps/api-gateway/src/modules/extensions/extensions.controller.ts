// apps/api-gateway/src/modules/extensions/extensions.controller.ts
import { Controller, Post, Body, Param } from '@nestjs/common';
import { ExtensionsService } from './extensions.service';

@Controller('extensions')
export class ExtensionsController {
  constructor(private readonly extensionsService: ExtensionsService) {}

  @Post(':storeId/install')
  installExtension(@Param('storeId') storeId: string, @Body() dto: any) {
    return this.extensionsService.registerAndInstall(storeId, dto);
  }

  @Post(':storeId/dispatch')
  triggerWebhook(
    @Param('storeId') storeId: string,
    @Body() body: { event: string; payload: unknown },
  ) {
    return this.extensionsService.dispatchStoreEvent(storeId, body.event, body.payload);
  }
}
