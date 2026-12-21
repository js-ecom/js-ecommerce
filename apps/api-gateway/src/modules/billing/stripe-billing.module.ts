import { Module } from '@nestjs/common';
import { StripeBillingController } from './stripe-billing.controller';
import { StripeBillingService } from './stripe-billing.service';

@Module({
  controllers: [StripeBillingController],
  providers: [StripeBillingService],
  exports: [StripeBillingService],
})
export class StripeBillingModule {}
