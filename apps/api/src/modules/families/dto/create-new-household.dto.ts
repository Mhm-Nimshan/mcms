import { SeparationReason } from "@prisma/client";
import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateNewHouseholdDto {
  @IsEnum(SeparationReason)
  separationReason!: SeparationReason;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  separationNotes?: string;
}
