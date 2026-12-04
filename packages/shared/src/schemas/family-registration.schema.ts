import { z } from "zod";
import {
  DOCUMENT_CATEGORIES,
  EDUCATION_CATEGORIES,
  HOME_OWNERSHIP_TYPES,
  RELATIONSHIP_TYPES,
  SEPARATION_REASONS,
  UTILITY_TYPES,
  WELFARE_CATEGORIES,
  WELFARE_SEVERITIES,
} from "../enums";
import { personRefSchema } from "./person.schema";

/**
 * Returned by GET /persons/search-duplicate when an NIC/phone hash hits an
 * existing Person. Drives the wizard's "Existing Person Found" intercept
 * modal and the action the officer picks.
 */
export const existingPersonActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("VIEW_PERSON"), personId: z.string().uuid() }),
  z.object({
    action: z.literal("LINK_TO_EXISTING_FAMILY"),
    personId: z.string().uuid(),
    familyId: z.string().uuid(),
    relationship: z.enum(RELATIONSHIP_TYPES),
  }),
  z.object({
    action: z.literal("CREATE_NEW_HOUSEHOLD"),
    personId: z.string().uuid(),
    separationReason: z.enum(SEPARATION_REASONS),
    separationNotes: z.string().trim().max(500).optional(),
  }),
]);
export type ExistingPersonAction = z.infer<typeof existingPersonActionSchema>;

// --- Step 2: Address & Master GN Division ---
export const familyAddressSchema = z.object({
  gnDivisionName: z.string().trim().min(1, "Enter a GN Division"),
  dsDivision: z.string().trim().min(1),
  district: z.string().trim().min(1),
  houseAddress: z.string().trim().min(1, "House address is required"),
});
export type FamilyAddressInput = z.infer<typeof familyAddressSchema>;

// --- Step 3: Financials & Housing Facilities ---
export const familyFinancialsSchema = z.object({
  monthlyIncome: z.coerce.number().nonnegative(),
  monthlyExpenditure: z.coerce.number().nonnegative(),
  homeOwnership: z.enum(HOME_OWNERSHIP_TYPES),
  utilities: z.array(z.enum(UTILITY_TYPES)).default([]),
  appliances: z.array(z.string().trim().min(1)).default([]),
});
export type FamilyFinancialsInput = z.infer<typeof familyFinancialsSchema>;

// --- Step 4: Family Members ---
export const familyMemberInputSchema = z.object({
  /** Stable client-side id used to cross-reference this member from the
   * education/welfare steps before the family is persisted. */
  localId: z.string().min(1),
  ref: personRefSchema,
  relationship: z.enum(RELATIONSHIP_TYPES),
});
export type FamilyMemberInput = z.infer<typeof familyMemberInputSchema>;

export const familyMembersStepSchema = z.object({
  members: z.array(familyMemberInputSchema).default([]),
});

// --- Step 5: Education Demands ---
export const educationRequirementInputSchema = z.object({
  memberLocalId: z.string().min(1),
  category: z.enum(EDUCATION_CATEGORIES),
  details: z.string().trim().max(1000).optional(),
  requestedAmount: z.coerce.number().nonnegative().optional(),
});
export type EducationRequirementInput = z.infer<typeof educationRequirementInputSchema>;

export const educationStepSchema = z.object({
  educationRequirements: z.array(educationRequirementInputSchema).default([]),
});

// --- Step 6: Welfare & Vulnerabilities ---
export const welfareRecordInputSchema = z.object({
  memberLocalId: z.string().min(1),
  category: z.enum(WELFARE_CATEGORIES),
  severity: z.enum(WELFARE_SEVERITIES).optional(),
  notes: z.string().trim().max(2000).optional(),
});
export type WelfareRecordInput = z.infer<typeof welfareRecordInputSchema>;

export const welfareStepSchema = z.object({
  welfareRecords: z.array(welfareRecordInputSchema).default([]),
});

// --- Step 7: Document Attachments & Notes ---
export const documentInputSchema = z.object({
  /** id returned by the upload endpoint after the file was stored. */
  documentId: z.string().uuid(),
  category: z.enum(DOCUMENT_CATEGORIES),
  description: z.string().trim().max(500).optional(),
});
export type DocumentInput = z.infer<typeof documentInputSchema>;

export const documentsStepSchema = z.object({
  documents: z.array(documentInputSchema).default([]),
  notes: z.string().trim().max(2000).optional(),
});

// --- Full wizard submission (Steps 1-8) ---
export const familyRegistrationSchema = z.object({
  headOfHousehold: personRefSchema.refine(
    (ref) => ref.mode === "EXISTING" || (!!ref.person.nic && !!ref.person.contactNumber),
    { message: "NIC and contact number are required for the head of household" },
  ),
  address: familyAddressSchema,
  financials: familyFinancialsSchema,
  members: familyMembersStepSchema.shape.members,
  educationRequirements: educationStepSchema.shape.educationRequirements,
  welfareRecords: welfareStepSchema.shape.welfareRecords,
  documents: documentsStepSchema.shape.documents,
  notes: z.string().trim().max(2000).optional(),
  confirmed: z.literal(true, {
    errorMap: () => ({ message: "Please review and confirm before submitting" }),
  }),
});
export type FamilyRegistrationInput = z.infer<typeof familyRegistrationSchema>;

/** Per-step schemas keyed by step index, used to validate each wizard step
 * independently as the officer moves forward (react-hook-form + zodResolver
 * per step) without requiring the whole form to be valid yet. */
export const familyRegistrationStepSchemas = [
  z.object({ headOfHousehold: personRefSchema }),
  familyAddressSchema,
  familyFinancialsSchema,
  familyMembersStepSchema,
  educationStepSchema,
  welfareStepSchema,
  documentsStepSchema,
  z.object({ confirmed: z.literal(true) }),
] as const;
