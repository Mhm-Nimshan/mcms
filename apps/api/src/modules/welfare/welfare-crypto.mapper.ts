import { Injectable } from "@nestjs/common";
import { EncryptionService } from "../../common/encryption/encryption.service";

/**
 * Encrypts WelfareRecord.notes the same way Person.medicalNotes is
 * encrypted — sensitive welfare/medical detail, not just a plain text field.
 */
@Injectable()
export class WelfareCryptoMapper {
  constructor(private readonly encryption: EncryptionService) {}

  encryptNotes(notes: string | null | undefined): string | null {
    return this.encryption.encryptNullable(notes, "welfareNotes");
  }
}
