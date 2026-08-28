import { IsBoolean, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from "class-validator";

export class UpdateCollectionTypeDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Z0-9_]+$/, {
    message: "code must contain only uppercase letters, digits, and underscores",
  })
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsUUID()
  defaultIncomeAccountId?: string;
}
