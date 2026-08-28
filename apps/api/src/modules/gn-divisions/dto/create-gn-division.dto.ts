import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateGnDivisionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  dsDivision!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  district!: string;
}
