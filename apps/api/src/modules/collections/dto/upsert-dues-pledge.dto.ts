import { Type } from "class-transformer";
import { IsBoolean, IsDate, IsNumber, IsOptional, IsPositive, IsUUID } from "class-validator";

export class UpsertDuesPledgeDto {
  @IsUUID()
  familyId!: string;

  @IsUUID()
  collectionTypeId!: string;

  @IsNumber()
  @IsPositive()
  monthlyAmount!: number;

  /** Defaults to the first of the current month when omitted. */
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  effectiveFrom?: Date;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
