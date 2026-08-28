import { z } from "zod";
import { ACCOUNT_TYPES } from "../enums";

export const accountSchema = z.object({
  name: z.string().trim().min(1),
  code: z.string().trim().min(1),
  type: z.enum(ACCOUNT_TYPES),
  isInternal: z.boolean().default(false),
  parentAccountId: z.string().uuid().optional(),
});
export type AccountInput = z.infer<typeof accountSchema>;

export const cashTransactionSchema = z
  .object({
    debitAccountId: z.string().uuid(),
    creditAccountId: z.string().uuid(),
    amount: z.coerce.number().positive(),
    date: z.coerce.date().optional(),
    description: z.string().trim().min(1),
    isInternalTransfer: z.boolean().default(false),
  })
  .refine((v) => v.debitAccountId !== v.creditAccountId, {
    message: "Debit and credit accounts must differ",
    path: ["creditAccountId"],
  });
export type CashTransactionInput = z.infer<typeof cashTransactionSchema>;

export const dailyCashClosingSchema = z.object({
  date: z.coerce.date(),
  notes: z.string().trim().max(1000).optional(),
});
export type DailyCashClosingInput = z.infer<typeof dailyCashClosingSchema>;
