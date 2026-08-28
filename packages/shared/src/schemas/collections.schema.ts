import { z } from "zod";
import { PAYMENT_METHODS } from "../enums";

export const collectionTypeSchema = z.object({
  name: z.string().trim().min(1),
  code: z
    .string()
    .trim()
    .min(1)
    .regex(/^[A-Z0-9_]+$/, "Code must be uppercase letters, numbers, underscores"),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
});
export type CollectionTypeInput = z.infer<typeof collectionTypeSchema>;

export const collectionPaymentSchema = z.object({
  collectionTypeId: z.string().uuid(),
  familyId: z.string().uuid().optional(),
  personId: z.string().uuid().optional(),
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  paidAt: z.coerce.date().optional(),
  notes: z.string().trim().max(500).optional(),
});
export type CollectionPaymentInput = z.infer<typeof collectionPaymentSchema>;

export const cancelCollectionPaymentSchema = z.object({
  reason: z.string().trim().min(1, "A cancellation reason is required"),
});

/** A family's standing monthly commitment for a collection type (e.g.
 * "Palli Vari" — the monthly mosque due) — see FamilyDuesPledge. */
export const duesPledgeSchema = z.object({
  familyId: z.string().uuid(),
  collectionTypeId: z.string().uuid(),
  monthlyAmount: z.coerce.number().positive(),
  effectiveFrom: z.coerce.date().optional(),
  isActive: z.boolean().default(true),
});
export type DuesPledgeInput = z.infer<typeof duesPledgeSchema>;
