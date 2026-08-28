/**
 * Canonical string-literal value lists shared between the Prisma schema
 * (apps/api/prisma/schema.prisma enums, which must use these exact values),
 * NestJS DTOs, and the frontend Zod schemas. Keeping one source of truth
 * here avoids the backend enum and the frontend enum drifting apart.
 */

export const ROLES = [
  "SUPER_ADMIN",
  "MOSQUE_ADMIN",
  "REGISTRATION_OFFICER",
  "FINANCE_OFFICER",
  "VIEWER",
] as const;
export type Role = (typeof ROLES)[number];

export const GENDERS = ["MALE", "FEMALE"] as const;
export type Gender = (typeof GENDERS)[number];

export const MARITAL_STATUSES = [
  "SINGLE",
  "MARRIED",
  "WIDOWED",
  "DIVORCED",
] as const;
export type MaritalStatus = (typeof MARITAL_STATUSES)[number];

export const RELATIONSHIP_TYPES = [
  "HEAD",
  "WIFE",
  "HUSBAND",
  "SON",
  "DAUGHTER",
  "PARENT",
  "SIBLING",
  "OTHER",
] as const;
export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export const SEPARATION_REASONS = [
  "MARRIAGE",
  "SEPARATE_HOUSEHOLD",
  "DECEASED",
  "RELOCATED",
  "OTHER",
] as const;
export type SeparationReason = (typeof SEPARATION_REASONS)[number];

export const HOME_OWNERSHIP_TYPES = [
  "OWN",
  "RENTED",
  "LIVING_WITH_FAMILY",
  "OTHER",
] as const;
export type HomeOwnershipType = (typeof HOME_OWNERSHIP_TYPES)[number];

export const UTILITY_TYPES = [
  "ELECTRICITY",
  "WATER",
  "TOILET",
  "GAS",
  "INTERNET",
] as const;
export type UtilityType = (typeof UTILITY_TYPES)[number];

export const EDUCATION_CATEGORIES = [
  "MADRASAH",
  "VOCATIONAL_TRAINING",
  "HIGHER_STUDIES",
  "SELF_EMPLOYMENT_GRANT",
] as const;
export type EducationCategory = (typeof EDUCATION_CATEGORIES)[number];

export const WELFARE_CATEGORIES = [
  "WIDOW",
  "DISABILITY",
  "CHRONIC_ILLNESS",
  "ORPHAN",
  "ELDERLY",
  "OTHER",
] as const;
export type WelfareCategory = (typeof WELFARE_CATEGORIES)[number];

export const WELFARE_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type WelfareSeverity = (typeof WELFARE_SEVERITIES)[number];

export const DOCUMENT_CATEGORIES = [
  "NIC_COPY",
  "INCOME_PROOF",
  "MEDICAL_REPORT",
  "PHOTO",
  "OTHER",
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const PAYMENT_METHODS = ["CASH", "BANK", "CHEQUE", "ONLINE"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ["COMPLETED", "CANCELLED", "REVERSED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ACCOUNT_TYPES = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "INCOME",
  "EXPENSE",
] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/** Common audit actions. AuditLog.action is a free-form string in the schema
 * (audits need to describe arbitrary events), these are just the well-known
 * ones reused across services so log messages stay consistent. */
export const AUDIT_ACTIONS = {
  CREATE: "CREATE",
  UPDATE: "UPDATE",
  CANCEL: "CANCEL",
  REVERSE: "REVERSE",
  FAMILY_TRANSFER: "FAMILY_TRANSFER",
  LOGIN: "LOGIN",
  LOGOUT: "LOGOUT",
  CASH_DAY_LOCK: "CASH_DAY_LOCK",
  CASH_DAY_UNLOCK: "CASH_DAY_UNLOCK",
} as const;

/** Roles allowed to see unmasked sensitive Person fields (nic, phone numbers,
 * income, medical notes). Everyone else gets masked values in API responses. */
export const UNMASKED_SENSITIVE_DATA_ROLES: Role[] = [
  "SUPER_ADMIN",
  "MOSQUE_ADMIN",
  "REGISTRATION_OFFICER",
];

/** Roles allowed to see unmasked financial fields specifically (income, and
 * finance module amounts) - finance officers need income data too. */
export const UNMASKED_FINANCIAL_DATA_ROLES: Role[] = [
  "SUPER_ADMIN",
  "MOSQUE_ADMIN",
  "REGISTRATION_OFFICER",
  "FINANCE_OFFICER",
];
