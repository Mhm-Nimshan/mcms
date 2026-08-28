import { HomeOwnershipType, UtilityType } from "@prisma/client";
import { IsArray, IsEnum, IsNumber, IsString, Min } from "class-validator";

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
  @IsEnum(UtilityType, { each: true })
  utilities!: UtilityType[];

  @IsArray()
  @IsString({ each: true })
  appliances!: string[];
}
