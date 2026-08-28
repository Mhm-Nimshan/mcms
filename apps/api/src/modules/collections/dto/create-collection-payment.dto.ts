import { PaymentMethod } from "@prisma/client";
import { Type } from "class-transformer";
import { IsDate, IsEnum, IsNumber, IsOptional, IsPositive, IsString, IsUUID } from "class-validator";

export class CreateCollectionPaymentDto {
  @IsUUID()
  collectionTypeId!: string;

  @IsOptional()
  @IsUUID()
  familyId?: string;

  @IsOptional()
  @IsUUID()
  personId?: string;

  @IsNumber()
  @IsPositive()
  amount!: number;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  /** Defaults to "now" in the service when omitted — lets back-dating a
   * payment recorded late without lying about paidAt after the fact. */
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  paidAt?: Date;

  @IsOptional()
  @IsString()
  notes?: string;
}
