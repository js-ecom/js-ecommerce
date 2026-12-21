import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import type { BillingPlanTier } from './billing.plans';
import { StripeBillingService } from './stripe-billing.service';

@Controller('billing/stripe')
export class StripeBillingController {
  constructor(private readonly billingService: StripeBillingService) {}

  @Get('plans')
  getPlans() {
    return this.billingService.getPlans();
  }

  @Post('checkout')
  createCheckout(
    @Body()
    body: {
      plan: BillingPlanTier;
      storeId: string;
      customerEmail?: string;
      customerId?: string;
      successUrl: string;
      cancelUrl: string;
    },
  ) {
    return this.billingService.createCheckoutSession(body);
  }

  @Post('portal')
  createPortal(@Body() body: { customerId: string; returnUrl: string }) {
    return this.billingService.createPortalSession(body.customerId, body.returnUrl);
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string | undefined,
  ) {
    const rawBody = req.rawBody ?? JSON.stringify(req.body ?? {});
    return this.billingService.handleWebhook(rawBody, signature);
  }
}
