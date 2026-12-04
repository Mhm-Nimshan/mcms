import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, MaxLength, ValidateNested } from "class-validator";
import { FamilyAddressDto } from "./family-address.dto";
import { FamilyFinancialsDto } from "./family-financials.dto";

/** Partial edit of a registered family: every section is optional, and a
 * section that is present replaces that section as a whole. */
export class UpdateFamilyDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => FamilyAddressDto)
  address?: FamilyAddressDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => FamilyFinancialsDto)
  financials?: FamilyFinancialsDto;
}
