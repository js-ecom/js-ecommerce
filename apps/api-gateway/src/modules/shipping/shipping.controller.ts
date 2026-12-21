import { Controller, Post, Body } from '@nestjs/common';
import { ShippingService } from './shipping.service';

@Controller('shipping')
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Post('rates')
  getRates(
    @Body()
    body: {
      storeId: string;
      destinationCountry: 'US' | 'IN' | 'GB' | 'AE';
      postalCode: string;
      weightKg?: number;
    },
  ) {
    return this.shippingService.calculateLiveRates(body);
  }
}
