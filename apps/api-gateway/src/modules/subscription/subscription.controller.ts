import { Controller, Post, Body, Headers, Req, BadRequestException } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { SubscriptionService } from './subscription.service';

@Controller('subscriptions')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Post('checkout-session')
  async createCheckoutSession(
    @Body()
    body: {
      storeId: string;
      email: string;
      plan: 'PRO' | 'ENTERPRISE';
      successUrl: string;
      cancelUrl: string;
    },
  ) {
    return this.subscriptionService.createCheckoutSession(body);
  }

  @Post('webhook')
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!req.rawBody) {
      throw new BadRequestException('Raw request body is required for Stripe webhook verification.');
    }
    return this.subscriptionService.handleStripeWebhook(req.rawBody, signature);
  }
}
