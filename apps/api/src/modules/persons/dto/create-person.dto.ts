import { Gender, MaritalStatus } from "@prisma/client";
import { Type } from "class-transformer";
import {
  IsDate,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class CreatePersonDto {
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  fullName!: string;

  /** Accepts either NIC format; validated for shape here, canonicalized for
   * blind-index matching by PersonCryptoMapper / BlindIndexService. */
  @IsOptional()
  @IsString()
  @Matches(/^(\d{9}[vVxX]|\d{12})$/, {
    message: "nic must be 9 digits + V/X, or 12 digits",
  })
  nic?: string;

  @IsEnum(Gender)
  gender!: Gender;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  dob?: Date;

  @IsOptional()
  @IsEnum(MaritalStatus)
  maritalStatus?: MaritalStatus;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  areaName?: string;

  @IsOptional()
  @IsString()
  contactNumber?: string;

  @IsOptional()
  @IsString()
  whatsappNumber?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyIncome?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  medicalNotes?: string;
}
