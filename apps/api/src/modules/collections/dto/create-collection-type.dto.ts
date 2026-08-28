import { IsBoolean, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from "class-validator";

export class CreateCollectionTypeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @IsString()
  @Matches(/^[A-Z0-9_]+$/, {
    message: "code must contain only uppercase letters, digits, and underscores",
  })
  code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  /** Ledger income account this collection type's payments credit when
   * auto-posting the double-entry CashTransaction. Optional — a collection
   * type with no chart-of-accounts mapping simply skips ledger posting. */
  @IsOptional()
  @IsUUID()
  defaultIncomeAccountId?: string;
}
