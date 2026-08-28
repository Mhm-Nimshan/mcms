import { SeparationReason } from "@prisma/client";
import { Type } from "class-transformer";
import {
  Equals,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from "class-validator";
import { PersonRefDto } from "./person-ref.dto";
import { FamilyAddressDto } from "./family-address.dto";
import { FamilyFinancialsDto } from "./family-financials.dto";
import { FamilyMemberInputDto } from "./family-member-input.dto";
import { EducationRequirementInputDto } from "./education-requirement-input.dto";
import { WelfareRecordInputDto } from "./welfare-record-input.dto";
import { DocumentInputDto } from "./document-input.dto";

/**
 * Full 8-step wizard submission. `headOfHousehold.mode` decides which of
 * FamilyService's two creation paths runs:
 *  - "NEW": brand-new person + brand-new family (first-time registration).
 *  - "EXISTING": the officer picked "Create New Household" after the
 *    duplicate-search intercept found this person already registered — a
 *    `separationReason` is then required, and FamilyService runs the
 *    4-step atomic transfer (close old membership, new Family, new
 *    FamilyMember, FamilyHistory event) before applying the rest of this
 *    payload to the new family.
 * ("Link to Existing Family" — the intercept's third option — does NOT
 * submit this DTO at all; it's the separate, simpler
 * POST /families/:id/members endpoint, see LinkMemberDto.)
 */
export class FamilyRegistrationDto {
  @ValidateNested()
  @Type(() => PersonRefDto)
  headOfHousehold!: PersonRefDto;

  @ValidateIf((o: FamilyRegistrationDto) => o.headOfHousehold?.mode === "EXISTING")
  @IsString()
  separationReason?: SeparationReason;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  separationNotes?: string;

  @ValidateNested()
  @Type(() => FamilyAddressDto)
  address!: FamilyAddressDto;

  @ValidateNested()
  @Type(() => FamilyFinancialsDto)
  financials!: FamilyFinancialsDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FamilyMemberInputDto)
  members!: FamilyMemberInputDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EducationRequirementInputDto)
  educationRequirements!: EducationRequirementInputDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WelfareRecordInputDto)
  welfareRecords!: WelfareRecordInputDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentInputDto)
  documents!: DocumentInputDto[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  /** Step 8: the officer must have reviewed the summary before submit. */
  @Equals(true)
  confirmed!: true;
}
