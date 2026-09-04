import { IsString, MinLength } from "class-validator";

/** Step 2: Address & Master GN Division. */
export class FamilyAddressDto {
  @IsString()
  @MinLength(1)
  gnDivisionName!: string;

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
