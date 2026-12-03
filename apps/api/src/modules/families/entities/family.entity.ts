import {
  DocumentCategory,
  EducationCategory,
  HomeOwnershipType,
  RelationshipType,
} from "@prisma/client";
import type { UtilityType } from "@mcms/shared";
import { PersonEntity } from "../../persons/entities/person.entity";
import { WelfareRecordEntity } from "../../welfare/entities/welfare-record.entity";

export interface FamilyMemberView {
  id: string;
  relationship: RelationshipType;
  isHead: boolean;
  isCurrent: boolean;
  dateJoined: Date;
  dateLeft: Date | null;
  person: PersonEntity;
}

export interface FamilyAddressView {
  gnDivisionId: string;
  gnDivisionName: string;
  dsDivision: string;
  district: string;
  houseAddress: string;
}

export interface FamilyFinancialsView {
  monthlyIncome: number;
  monthlyExpenditure: number;
  /** monthlyIncome - monthlyExpenditure, derived, never stored. */
  disposableIncome: number;
  homeOwnership: HomeOwnershipType;
  utilities: UtilityType[];
  appliances: string[];
}

export interface EducationRequirementView {
  id: string;
  personId: string;
  category: EducationCategory;
  details: string | null;
  requestedAmount: number | null;
  isFulfilled: boolean;
}

export interface DocumentView {
  id: string;
  category: DocumentCategory;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  description: string | null;
  createdAt: Date;
}

export interface FamilyHistoryView {
  id: string;
  previousFamilyId: string | null;
  newFamilyId: string;
  reason: string;
  notes: string | null;
  approvedById: string;
  createdAt: Date;
}

/**
 * Full profile backing FamilyProfileView's tabs: Overview (family +
 * address + financials), Family Tree (members), Welfare (welfareRecords).
 * The Financial/Ledger History and Audit History tabs are served by the
 * Collections and Audit modules respectively (GET /collections/payments?
 * familyId=..., GET /audit-logs?entityType=Family&entityId=...) rather than
 * nested here, to keep this module decoupled from those.
 */
export class FamilyProfileEntity {
  id!: string;
  mosqueId!: string;
  registrationCode!: string;
  isActive!: boolean;
  notes!: string | null;
  createdAt!: Date;

  address!: FamilyAddressView | null;
  financials!: FamilyFinancialsView | null;
  members!: FamilyMemberView[];
  educationRequirements!: EducationRequirementView[];
  welfareRecords!: WelfareRecordEntity[];
  documents!: DocumentView[];
  history!: FamilyHistoryView[];

  constructor(partial: Partial<FamilyProfileEntity>) {
    Object.assign(this, partial);
  }
}

export class FamilySummaryEntity {
  id!: string;
  registrationCode!: string;
  isActive!: boolean;
  headName!: string | null;
  memberCount!: number;
  gnDivisionName!: string | null;
  createdAt!: Date;

  constructor(partial: Partial<FamilySummaryEntity>) {
    Object.assign(this, partial);
  }
}

/** One row of the utilities/appliances report (GET /families/report) — see
 * FamiliesService.listUtilitiesReport. */
export class FamilyUtilitiesReportEntity {
  id!: string;
  registrationCode!: string;
  headName!: string | null;
  gnDivisionName!: string | null;
  homeOwnership!: HomeOwnershipType | null;
  monthlyIncome!: number | null;
  utilities!: UtilityType[];
  appliances!: string[];

  constructor(partial: Partial<FamilyUtilitiesReportEntity>) {
    Object.assign(this, partial);
  }
}
