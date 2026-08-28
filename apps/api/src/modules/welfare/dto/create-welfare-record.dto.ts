import { WelfareCategory, WelfareSeverity } from "@prisma/client";
import { IsEnum, IsOptional, IsString, IsUUID } from "class-validator";

export class CreateWelfareRecordDto {
  @IsUUID()
  familyId!: string;

  @IsUUID()
  personId!: string;

  @IsEnum(WelfareCategory)
  category!: WelfareCategory;

  @IsOptional()
  @IsEnum(WelfareSeverity)
  severity?: WelfareSeverity;

  @IsOptional()
  @IsString()
  notes?: string;
}
