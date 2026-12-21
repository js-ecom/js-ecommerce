import { Controller, Post, Body } from '@nestjs/common';
import { PaymentService } from './payment.service';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('checkout')
  checkout(
    @Body()
    body: {
      storeId: string;
      userId: string;
      amount: number;
      currency: string;
      rail: 'STRIPE' | 'UPI' | 'CRYPTO';
    },
  ) {
    return this.paymentService.processCheckout(body);
  }
}
