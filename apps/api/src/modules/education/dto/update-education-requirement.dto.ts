import { IsBoolean, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class UpdateEducationRequirementDto {
  @IsOptional()
  @IsString()
  details?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  requestedAmount?: number;

  @IsOptional()
  @IsBoolean()
  isFulfilled?: boolean;
}
