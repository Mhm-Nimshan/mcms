import { IsString, IsUUID, MinLength } from "class-validator";

/** Step 2: Address & Master GN Division. */
export class FamilyAddressDto {
  @IsUUID()
  gnDivisionId!: string;

  @IsString()
  @MinLength(1)
  dsDivision!: string;

  @IsString()
  @MinLength(1)
  district!: string;

  @IsString()
  @MinLength(1)
  houseAddress!: string;
}
