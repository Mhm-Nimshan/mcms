import { IsString, MinLength } from "class-validator";

export class CancelCollectionPaymentDto {
  @IsString()
  @MinLength(1)
  reason!: string;
}
