import { PaymentMethod } from "@prisma/client";
import { Type } from "class-transformer";
import { IsDate, IsEnum, IsNumber, IsOptional, IsPositive, IsString, IsUUID, MaxLength } from "class-validator";

/** Admin correction of a COMPLETED payment. Every field is optional. */
export class UpdateCollectionPaymentDto {
  @IsOptional()
  @IsUUID()
  collectionTypeId?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  amount?: number;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  paidAt?: Date;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
