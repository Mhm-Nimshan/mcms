import type {
  DocumentCategory,
  EducationCategory,
  Gender,
  HomeOwnershipType,
  MaritalStatus,
  RelationshipType,
  SeparationReason,
  UtilityType,
  WelfareCategory,
  WelfareSeverity,
} from "@mcms/shared";

export interface PersonDraft {
  fullName: string;
  nic: string;
  gender: Gender;
  dob: string; // yyyy-mm-dd, from <input type="date">
  maritalStatus?: MaritalStatus;
  areaName?: string;
  contactNumber: string;
  whatsappNumber?: string;
  monthlyIncome?: number;
  medicalNotes?: string;
}

export type PersonRefDraft =
  | { mode: "EXISTING"; personId: string; displayName: string }
  | { mode: "NEW"; person: PersonDraft };

export interface MemberDraft {
  localId: string;
  ref: PersonRefDraft;
  relationship: RelationshipType;
}

export interface EducationDraft {
  localId: string;
  memberLocalId: string;
  category: EducationCategory;
  details?: string;
  requestedAmount?: number;
}

export interface WelfareDraft {
  localId: string;
  memberLocalId: string;
  category: WelfareCategory;
  severity?: WelfareSeverity;
  notes?: string;
}

export interface DocumentDraft {
  documentId: string;
  category: DocumentCategory;
  description?: string;
  originalFilename: string;
}

export interface AddressDraft {
  gnDivisionName: string;
  dsDivision: string;
  district: string;
  houseAddress: string;
}

export interface FinancialsDraft {
  monthlyIncome: number;
  monthlyExpenditure: number;
  homeOwnership: HomeOwnershipType;
  utilities: UtilityType[];
  appliances: string[];
}

export interface WizardState {
  headOfHousehold: PersonRefDraft | null;
  separationReason?: SeparationReason;
  separationNotes?: string;
  address: AddressDraft | null;
  financials: FinancialsDraft | null;
  members: MemberDraft[];
  educationRequirements: EducationDraft[];
  welfareRecords: WelfareDraft[];
  documents: DocumentDraft[];
  notes?: string;
}

export const EMPTY_WIZARD_STATE: WizardState = {
  headOfHousehold: null,
  address: null,
  financials: null,
  members: [],
  educationRequirements: [],
  welfareRecords: [],
  documents: [],
};

export const WIZARD_STEPS = [
  "Head of Household",
  "Address",
  "Financials & Housing",
  "Family Members",
  "Education Needs",
  "Welfare & Vulnerabilities",
  "Documents",
  "Summary",
] as const;

/** Every member draft gets a stable client-side id; the head of household is
 * always addressable as "HEAD" from the education/welfare steps. */
export function memberLabel(state: WizardState, memberLocalId: string): string {
  if (memberLocalId === "HEAD") {
    if (!state.headOfHousehold) return "Head of household";
    return state.headOfHousehold.mode === "EXISTING"
      ? state.headOfHousehold.displayName
      : state.headOfHousehold.person.fullName || "Head of household";
  }
  const member = state.members.find((m) => m.localId === memberLocalId);
  if (!member) return "Unknown member";
  return member.ref.mode === "EXISTING" ? member.ref.displayName : member.ref.person.fullName || "Unnamed";
}
