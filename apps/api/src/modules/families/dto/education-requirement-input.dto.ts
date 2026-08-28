import { EducationCategory } from "@prisma/client";
import { IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";

/** Step 5: per-member education/vocational/grant demand. */
export class EducationRequirementInputDto {
  /** Must match a FamilyMemberInputDto.localId from step 4, or the literal
   * "HEAD" to attach the requirement to the head of household. */
  @IsString()
  memberLocalId!: string;

  @IsEnum(EducationCategory)
  category!: EducationCategory;

  @IsOptional()
  @IsString()
  details?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  requestedAmount?: number;
}
