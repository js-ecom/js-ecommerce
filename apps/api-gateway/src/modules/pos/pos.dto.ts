import { IsString, IsArray, IsNumber, IsEnum, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export enum PaymentRailDto {
  STRIPE = 'STRIPE',
  UPI = 'UPI',
  CRYPTO = 'CRYPTO',
}

export class OrderItemDto {
  @IsString()
  productId: string;

  @IsNumber()
  quantity: number;

  @IsNumber()
  price: number;
}

export class SyncOrderDto {
  @IsString()
  localOrderId: string;

  @IsString()
  storeId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @IsNumber()
  totalAmount: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsEnum(PaymentRailDto)
  paymentRail: PaymentRailDto;

  @IsString()
  createdAt: string;
}
