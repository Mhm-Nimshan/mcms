import { RelationshipType } from "@prisma/client";
import { Type } from "class-transformer";
import { IsEnum, IsString, ValidateNested } from "class-validator";
import { PersonRefDto } from "./person-ref.dto";

/** Step 4: one row of the dynamic family-member list builder. */
export class FamilyMemberInputDto {
  /** Client-generated id so steps 5/6 can reference this member before the
   * family (and therefore real person ids for NEW refs) exist server-side. */
  @IsString()
  localId!: string;

  @ValidateNested()
  @Type(() => PersonRefDto)
  ref!: PersonRefDto;

  @IsEnum(RelationshipType)
  relationship!: RelationshipType;
}
