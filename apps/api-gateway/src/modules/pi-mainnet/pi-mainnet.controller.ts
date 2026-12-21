import {
  Controller,
  Post,
  Body,
  Headers,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { PiMainnetService } from './pi-mainnet.service';
import type { PiPlatformWebhookPayload } from './pi-mainnet.service';

@Controller('pi')
export class PiMainnetController {
  constructor(private readonly piMainnetService: PiMainnetService) {}

  @Post('auth/verify')
  verifyAuth(@Body() body: { accessToken: string }) {
    return this.piMainnetService.verifyUserAccessToken(body.accessToken);
  }

  @Post('payments/approve')
  approvePayment(
    @Body()
    body: {
      paymentId: string;
      storeId: string;
      orderId: string;
      amountPi?: number;
      memo?: string;
    },
  ) {
    return this.piMainnetService.approvePayment(body);
  }

  @Post('payments/complete')
  completePayment(
    @Body()
    body: {
      paymentId: string;
      txid: string;
      storeId?: string;
      orderId?: string;
    },
  ) {
    return this.piMainnetService.completePayment(body);
  }

  @Post('payments/incomplete')
  resolveIncomplete(@Body() body: { paymentId: string; txid?: string }) {
    return this.piMainnetService.resolveIncompletePayment(body.paymentId, body.txid);
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-pi-signature') signature: string | undefined,
    @Body() payload: PiPlatformWebhookPayload,
  ) {
    const rawPayload = req.rawBody ?? JSON.stringify(payload);
    this.piMainnetService.verifyWebhookSignature(rawPayload, signature);
    return this.piMainnetService.handlePlatformWebhook(payload);
  }
}
