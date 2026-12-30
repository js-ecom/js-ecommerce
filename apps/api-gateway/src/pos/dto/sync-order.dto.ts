import { IsEnum, IsNumber, IsString, IsArray, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export enum PaymentRail {
  STRIPE = 'STRIPE',
  UPI = 'UPI',
  CRYPTO = 'CRYPTO',
  PI_NETWORK = 'PI_NETWORK',
}

export class PosOrderItemDto {
  @IsString()
  productId!: string;

  @IsNumber()
  quantity!: number;

  @IsNumber()
  unitPrice!: number;
}

export class SyncOrderDto {
  @IsString()
  storeId!: string;

  @IsString()
  localOrderId!: string;

  @IsEnum(PaymentRail)
  paymentRail!: PaymentRail;

  @IsNumber()
  totalAmount!: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PosOrderItemDto)
  items!: PosOrderItemDto[];

  @IsOptional()
  @IsString()
  customerEmail?: string;
}
