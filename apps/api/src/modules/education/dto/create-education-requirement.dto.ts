import { EducationCategory } from "@prisma/client";
import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Min } from "class-validator";

export class CreateEducationRequirementDto {
  @IsUUID()
  familyId!: string;

  @IsUUID()
  personId!: string;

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
