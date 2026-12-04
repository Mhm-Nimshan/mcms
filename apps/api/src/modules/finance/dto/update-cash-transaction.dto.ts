import { Type } from "class-transformer";
import { IsBoolean, IsDate, IsOptional, IsPositive, IsString, IsUUID, MinLength } from "class-validator";

/** Admin correction of a manual COMPLETED cash transaction. All optional. */
export class UpdateCashTransactionDto {
  @IsOptional()
  @IsUUID()
  debitAccountId?: string;

  @IsOptional()
  @IsUUID()
  creditAccountId?: string;

  @IsOptional()
  @IsPositive()
  amount?: number;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date?: Date;

  @IsOptional()
  @IsString()
  @MinLength(1)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isInternalTransfer?: boolean;
}
