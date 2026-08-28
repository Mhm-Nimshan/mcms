import { IsBoolean, IsOptional, IsString, IsUUID, MaxLength, MinLength } from "class-validator";

/**
 * Deliberately does NOT allow updating `type` or `code`:
 * - `type` drives how every other finance calculation treats this account
 *   (which side of income/expense it belongs to, debit/credit meaning),
 *   so letting it change after transactions already reference the account
 *   would silently corrupt historical reporting.
 * - `code` is how well-known accounts (e.g. "CASH") get looked up by the
 *   cash-book, summary, and daily-closing services — renaming it out from
 *   under them would silently break those lookups.
 * Only structural/bookkeeping fields are editable after creation.
 */
export class UpdateAccountDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;

  @IsOptional()
  @IsUUID()
  parentAccountId?: string;
}
