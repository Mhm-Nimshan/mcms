import { HomeOwnershipType } from "@prisma/client";
import { UTILITY_TYPES, UtilityType } from "@mcms/shared";
import { IsArray, IsEnum, IsIn, IsNumber, IsString, Min } from "class-validator";

/** Step 3: Financials & Housing Facilities. */
export class FamilyFinancialsDto {
  @IsNumber()
  @Min(0)
  monthlyIncome!: number;

  @IsNumber()
  @Min(0)
  monthlyExpenditure!: number;

  @IsEnum(HomeOwnershipType)
  homeOwnership!: HomeOwnershipType;

  @IsArray()
  @IsIn(UTILITY_TYPES, { each: true })
  utilities!: UtilityType[];

  @IsArray()
  @IsString({ each: true })
  appliances!: string[];
}
