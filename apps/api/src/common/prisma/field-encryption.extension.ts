import { Prisma } from "@prisma/client";
import { EncryptionService } from "../encryption/encryption.service";

/**
 * Auto-decrypt-on-read via Prisma's `result` client extension component:
 * every query result for `Person`/`WelfareRecord` gets virtual, type-safe
 * plaintext fields computed from the `*Encrypted` columns, automatically,
 * for every findMany/findFirst/findUnique/create/update return value.
 *
 * There is deliberately NO symmetric "auto-encrypt-on-write" extension here:
 * Prisma's stable extension API has no type-safe way to accept a virtual
 * *input* field on `create`/`update` args (the `result` component only
 * covers outputs). Encrypting on write is instead centralized in
 * `person-crypto.mapper.ts` / `welfare-crypto.mapper.ts`, which every
 * mutating service method must go through to build its Prisma `data` object
 * — one reviewable chokepoint instead of implicit Prisma-level magic that
 * would need unsafe casts to type-check.
 */
export function createFieldEncryptionExtension(encryption: EncryptionService) {
  return Prisma.defineExtension({
    name: "field-encryption",
    result: {
      person: {
        nic: {
          needs: { nicEncrypted: true },
          compute(person) {
            return encryption.decryptNullable(person.nicEncrypted, "nic");
          },
        },
        contactNumber: {
          needs: { contactNumberEncrypted: true },
          compute(person) {
            return encryption.decryptNullable(person.contactNumberEncrypted, "contactNumber");
          },
        },
        whatsappNumber: {
          needs: { whatsappNumberEncrypted: true },
          compute(person) {
            return encryption.decryptNullable(person.whatsappNumberEncrypted, "whatsappNumber");
          },
        },
        monthlyIncome: {
          needs: { monthlyIncomeEncrypted: true },
          compute(person) {
            const plaintext = encryption.decryptNullable(
              person.monthlyIncomeEncrypted,
              "monthlyIncome",
            );
            return plaintext == null ? null : Number(plaintext);
          },
        },
        medicalNotes: {
          needs: { medicalNotesEncrypted: true },
          compute(person) {
            return encryption.decryptNullable(person.medicalNotesEncrypted, "medicalNotes");
          },
        },
      },
      welfareRecord: {
        notes: {
          needs: { notesEncrypted: true },
          compute(record) {
            return encryption.decryptNullable(record.notesEncrypted, "welfareNotes");
          },
        },
      },
    },
  });
}
