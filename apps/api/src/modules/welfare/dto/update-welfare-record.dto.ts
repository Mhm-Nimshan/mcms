import { WelfareSeverity } from "@prisma/client";
import { IsBoolean, IsEnum, IsOptional, IsString } from "class-validator";

export class UpdateWelfareRecordDto {
  @IsOptional()
  @IsEnum(WelfareSeverity)
  severity?: WelfareSeverity;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
