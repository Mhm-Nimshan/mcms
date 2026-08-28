import { WelfareCategory, WelfareSeverity } from "@prisma/client";
import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";

/** Step 6: per-member welfare/vulnerability record. `notes` is sensitive
 * (medical/welfare detail) and gets encrypted like Person.medicalNotes. */
export class WelfareRecordInputDto {
  @IsString()
  memberLocalId!: string;

  @IsEnum(WelfareCategory)
  category!: WelfareCategory;

  @IsOptional()
  @IsEnum(WelfareSeverity)
  severity?: WelfareSeverity;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
