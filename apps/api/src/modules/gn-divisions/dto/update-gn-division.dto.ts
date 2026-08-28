import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class UpdateGnDivisionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  dsDivision?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  district?: string;
}
