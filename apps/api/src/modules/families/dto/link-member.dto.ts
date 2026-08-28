import { RelationshipType } from "@prisma/client";
import { IsEnum, IsUUID } from "class-validator";

/** The intercept modal's "Link to Existing Family" action: attach an
 * already-registered person to an already-existing family. No new Family
 * row, no FamilyHistory event — nothing about the person's household
 * actually changed, so there's nothing to log a transfer for. */
export class LinkMemberDto {
  @IsUUID()
  personId!: string;

  @IsEnum(RelationshipType)
  relationship!: RelationshipType;
}
