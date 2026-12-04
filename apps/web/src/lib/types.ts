import type {
  AccountType,
  DocumentCategory,
  EducationCategory,
  Gender,
  HomeOwnershipType,
  MaritalStatus,
  PaymentMethod,
  PaymentStatus,
  RelationshipType,
  Role,
  SeparationReason,
  UtilityType,
  WelfareCategory,
  WelfareSeverity,
} from "@mcms/shared";

export interface Mosque {
  id: string;
  name: string;
  registrationNo: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
}

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  mosqueId: string | null;
}

export interface PersonResponse {
  id: string;
  mosqueId: string;
  fullName: string;
  gender: Gender;
  dob: string | null;
  maritalStatus: MaritalStatus | null;
  areaName: string | null;
  nic: string | null;
  contactNumber: string | null;
  whatsappNumber: string | null;
  monthlyIncome: number | string | null;
  medicalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DuplicateSearchResult {
  person: PersonResponse;
  currentFamily: { id: string; registrationCode: string } | null;
}

export interface GnDivision {
  id: string;
  mosqueId: string;
  name: string;
  code: string | null;
  dsDivision: string;
  district: string;
}

export interface FamilySummary {
  id: string;
  registrationCode: string;
  isActive: boolean;
  headName: string | null;
  memberCount: number;
  gnDivisionName: string | null;
  createdAt: string;
}

export interface FamilyMemberView {
  id: string;
  relationship: RelationshipType;
  isHead: boolean;
  isCurrent: boolean;
  dateJoined: string;
  dateLeft: string | null;
  person: PersonResponse;
}

export interface EducationRequirementView {
  id: string;
  personId: string;
  category: EducationCategory;
  details: string | null;
  requestedAmount: number | string | null;
  isFulfilled: boolean;
}

export interface WelfareRecordView {
  id: string;
  familyId: string;
  personId: string;
  category: WelfareCategory;
  severity: WelfareSeverity | null;
  isActive: boolean;
  createdAt: string;
  notes: string | null;
}

export interface DocumentView {
  id: string;
  category: DocumentCategory;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  description: string | null;
  createdAt: string;
}

export interface FamilyHistoryView {
  id: string;
  previousFamilyId: string | null;
  newFamilyId: string;
  reason: string;
  notes: string | null;
  approvedById: string;
  createdAt: string;
}

export interface FamilyProfile {
  id: string;
  mosqueId: string;
  registrationCode: string;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  address: {
    gnDivisionId: string;
    gnDivisionName: string;
    dsDivision: string;
    district: string;
    houseAddress: string;
  } | null;
  financials: {
    monthlyIncome: number;
    monthlyExpenditure: number;
    disposableIncome: number;
    homeOwnership: HomeOwnershipType;
    utilities: UtilityType[];
    appliances: string[];
  } | null;
  members: FamilyMemberView[];
  educationRequirements: EducationRequirementView[];
  welfareRecords: WelfareRecordView[];
  documents: DocumentView[];
  history: FamilyHistoryView[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CollectionType {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  defaultIncomeAccountId: string | null;
}

export interface Receipt {
  id: string;
  receiptNumber: string;
  issuedAt: string;
}

export interface CollectionPayment {
  id: string;
  collectionTypeId: string;
  familyId: string | null;
  personId: string | null;
  amount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  paidAt: string;
  notes: string | null;
  cancelledReason: string | null;
  cancelledAt: string | null;
  collectionType?: CollectionType;
  receipt?: Receipt | null;
  family?: { id: string; registrationCode: string } | null;
}

export interface Account {
  id: string;
  name: string;
  code: string;
  type: AccountType;
  isInternal: boolean;
  isActive: boolean;
  parentAccountId: string | null;
}

export interface CashTransaction {
  id: string;
  debitAccountId: string;
  creditAccountId: string;
  debitAccount?: Account;
  creditAccount?: Account;
  amount: number;
  date: string;
  description: string;
  isInternalTransfer: boolean;
  status: PaymentStatus;
  collectionPaymentId?: string | null;
  reversalOfId?: string | null;
}

export interface CashBookEntry {
  id: string;
  date: string;
  description: string;
  debitAccountId: string;
  creditAccountId: string;
  amount: number;
  direction: "DEBIT" | "CREDIT";
  status: PaymentStatus;
  runningBalance: number;
}

export interface CashBook {
  account: Account;
  openingBalance: number;
  entries: CashBookEntry[];
  closingBalance: number;
}

export interface FinanceSummary {
  totalIncome: number;
  totalExpense: number;
  netSurplus: number;
}

export interface DailyCashClosing {
  id: string;
  date: string;
  openingBalance: number;
  totalReceipts: number;
  totalPayments: number;
  closingBalance: number;
  isLocked: boolean;
  notes: string | null;
}

export interface DuesPledge {
  id: string;
  familyId: string;
  collectionTypeId: string;
  monthlyAmount: number;
  effectiveFrom: string;
  isActive: boolean;
  collectionType?: CollectionType;
}

export type DuesMonthStatus = "PENDING" | "PARTIAL" | "PAID" | "OVERPAID" | "NOT_APPLICABLE";

export interface DuesMonthEntry {
  month: number;
  expected: number;
  paid: number;
  status: DuesMonthStatus;
}

export interface DuesLedgerRow {
  familyId: string;
  registrationCode: string;
  headName: string | null;
  monthlyAmount: number;
  effectiveFrom: string;
  isActive: boolean;
  months: DuesMonthEntry[];
  yearExpected: number;
  yearPaid: number;
  yearPending: number;
}

export interface FamilyUtilitiesReportRow {
  id: string;
  registrationCode: string;
  headName: string | null;
  gnDivisionName: string | null;
  homeOwnership: HomeOwnershipType | null;
  monthlyIncome: number | null;
  utilities: UtilityType[];
  appliances: string[];
}

export interface AuditLogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor: { id: string; fullName: string; email: string; role: Role } | null;
}

export type { SeparationReason };
