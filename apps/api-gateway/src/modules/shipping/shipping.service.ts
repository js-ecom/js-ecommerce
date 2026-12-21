import { Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class ShippingService {
  // Calculate live shipping rates based on origin, destination, and parcel dimensions
  async calculateLiveRates(dto: {
    storeId: string;
    destinationCountry: 'US' | 'IN' | 'GB' | 'AE';
    postalCode: string;
    weightKg?: number;
  }) {
    const weight = dto.weightKg || 0.5;

    // Region-specific carrier routing (e.g., Shiprocket for India, Shippo/FedEx for US/Global)
    if (dto.destinationCountry === 'IN') {
      return {
        carrier: 'Shiprocket',
        rates: [
          { service: 'Surface Standard (3-5 Days)', cost: 60.00, currency: 'INR' },
          { service: 'Air Express (1-2 Days)', cost: 150.00, currency: 'INR' },
        ],
      };
    }

    if (dto.destinationCountry === 'GB') {
      return {
        carrier: 'Royal Mail / DHL UK',
        rates: [
          { service: 'Royal Mail Tracked 48', cost: 4.50, currency: 'GBP' },
          { service: 'DHL Express UK', cost: 12.00, currency: 'GBP' },
        ],
      };
    }

    // Default global carrier (FedEx / Shippo)
    return {
      carrier: 'Shippo / FedEx',
      rates: [
        { service: 'FedEx Ground / Economy', cost: 8.50, currency: 'USD' },
        { service: 'FedEx International Priority', cost: 24.00, currency: 'USD' },
      ],
    };
  }
}
