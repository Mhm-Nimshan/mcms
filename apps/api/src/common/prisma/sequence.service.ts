import { Injectable } from "@nestjs/common";
import { ExtendedTransactionClient } from "./prisma.service";

/**
 * Atomic human-readable serial generator backing `Family.registrationCode`
 * (FAM-YYYY-XXXXXX) and `Receipt.receiptNumber` (MCR-YYYY-XXXXXX). Must be
 * called with the `tx` client of the caller's own `$transaction` so the
 * increment and the row it labels commit or roll back together.
 */
@Injectable()
export class SequenceService {
  async nextValue(tx: ExtendedTransactionClient, key: string): Promise<number> {
    const row = await tx.sequenceCounter.upsert({
      where: { id: key },
      create: { id: key, value: 1 },
      update: { value: { increment: 1 } },
    });
    return row.value;
  }

  formatCode(prefix: string, year: number, value: number): string {
    return `${prefix}-${year}-${String(value).padStart(6, "0")}`;
  }
}
