import { z } from "zod";
import { GENDERS, MARITAL_STATUSES } from "../enums";
import { isValidNic } from "../normalize/nic";
import { isValidSriLankanPhone } from "../normalize/phone";

export const nicSchema = z
  .string()
  .trim()
  .min(1, "NIC is required")
  .refine(isValidNic, "Enter a valid NIC (9 digits + V/X, or 12 digits)");

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .refine(isValidSriLankanPhone, "Enter a valid Sri Lankan phone number");

export const optionalPhoneSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || isValidSriLankanPhone(v), "Enter a valid Sri Lankan phone number")
  .optional()
  .or(z.literal(""));

const emptyToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v);

/** NIC / contact are optional for non-head members; validated only when given.
 * The head of household is required to have both (see familyRegistrationSchema). */
export const optionalNicSchema = z.preprocess(emptyToUndefined, nicSchema.optional());
export const optionalContactSchema = z.preprocess(emptyToUndefined, phoneSchema.optional());

/** New-person capture form, used for the head of household or any new dependent. */
export const personInputSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  nic: optionalNicSchema,
  gender: z.enum(GENDERS),
  // Optional: the form sends "" or omits it when unknown.
  dob: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.date().optional()),
  maritalStatus: z.enum(MARITAL_STATUSES).optional(),
  areaName: z.string().trim().max(200).optional(),
  contactNumber: optionalContactSchema,
  whatsappNumber: optionalPhoneSchema,
  monthlyIncome: z.coerce.number().nonnegative().optional(),
  medicalNotes: z.string().trim().max(2000).optional(),
});
export type PersonInput = z.infer<typeof personInputSchema>;

/** Step 1 / any "attach existing or create new" picker. */
export const personRefSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("EXISTING"), personId: z.string().uuid() }),
  z.object({ mode: z.literal("NEW"), person: personInputSchema }),
]);
export type PersonRef = z.infer<typeof personRefSchema>;

export const personSearchSchema = z
  .object({
    nic: z.string().trim().optional(),
    phone: z.string().trim().optional(),
  })
  .refine((v) => !!v.nic || !!v.phone, "Provide an NIC or phone number to search");
export type PersonSearchInput = z.infer<typeof personSearchSchema>;
