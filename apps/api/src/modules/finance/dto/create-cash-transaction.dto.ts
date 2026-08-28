import { Type } from "class-transformer";
import { IsBoolean, IsDate, IsOptional, IsPositive, IsString, IsUUID, MinLength } from "class-validator";

export class CreateCashTransactionDto {
  @IsUUID()
  debitAccountId!: string;

  @IsUUID()
  creditAccountId!: string;

  @IsPositive()
  amount!: number;

  /** Defaults to "now" (service-side) when omitted. */
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date?: Date;

  @IsString()
  @MinLength(1)
  description!: string;

  @IsOptional()
  @IsBoolean()
  isInternalTransfer?: boolean;
}
