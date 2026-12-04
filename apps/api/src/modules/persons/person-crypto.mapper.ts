import { Injectable } from "@nestjs/common";
import { Gender, MaritalStatus, Prisma } from "@prisma/client";
import { normalizeNameForMatch } from "@mcms/shared";
import { EncryptionService } from "../../common/encryption/encryption.service";
import { BlindIndexService } from "../../common/encryption/blind-index.service";

export interface PersonPlaintextInput {
  fullName: string;
  gender: Gender;
  dob?: Date | null;
  maritalStatus?: MaritalStatus | null;
  areaName?: string | null;
  nic?: string | null;
  contactNumber?: string | null;
  whatsappNumber?: string | null;
  monthlyIncome?: number | null;
  medicalNotes?: string | null;
}

/**
 * Single chokepoint for turning a plaintext person payload into the Prisma
 * `data` object with every sensitive field encrypted and its blind-index
 * hash computed. Every mutating Person write (here, and the new-dependent
 * paths inside FamilyService) MUST go through this mapper rather than
 * building `data` by hand, so encryption can never be accidentally skipped.
 */
@Injectable()
export class PersonCryptoMapper {
  constructor(
    private readonly encryption: EncryptionService,
    private readonly blindIndex: BlindIndexService,
  ) {}

  toCreateData(mosqueId: string, input: PersonPlaintextInput): Prisma.PersonUncheckedCreateInput {
    return {
      mosqueId,
      fullName: input.fullName,
      normalizedName: normalizeNameForMatch(input.fullName),
      gender: input.gender,
      dob: input.dob ?? null,
      maritalStatus: input.maritalStatus ?? null,
      areaName: input.areaName ?? null,
      // NIC / contact are optional for non-head members: store NULL (not "")
      // so the unique nicHash index never sees a shared empty value.
      nicEncrypted: input.nic ? this.encryption.encrypt(input.nic, "nic") : null,
      nicHash: input.nic ? this.blindIndex.hashNic(input.nic) : null,
      contactNumberEncrypted: input.contactNumber
        ? this.encryption.encrypt(input.contactNumber, "contactNumber")
        : null,
      phoneHash: input.contactNumber ? this.blindIndex.hashPhone(input.contactNumber) : null,
      whatsappNumberEncrypted: this.encryption.encryptNullable(
        input.whatsappNumber,
        "whatsappNumber",
      ),
      monthlyIncomeEncrypted:
        input.monthlyIncome == null
          ? null
          : this.encryption.encrypt(String(input.monthlyIncome), "monthlyIncome"),
      medicalNotesEncrypted: this.encryption.encryptNullable(input.medicalNotes, "medicalNotes"),
    };
  }

  toUpdateData(input: Partial<PersonPlaintextInput>): Prisma.PersonUncheckedUpdateInput {
    const data: Prisma.PersonUncheckedUpdateInput = {};

    if (input.fullName !== undefined) {
      data.fullName = input.fullName;
      data.normalizedName = normalizeNameForMatch(input.fullName);
    }
    if (input.gender !== undefined) data.gender = input.gender;
    if (input.dob !== undefined) data.dob = input.dob;
    if (input.maritalStatus !== undefined) data.maritalStatus = input.maritalStatus;
    if (input.areaName !== undefined) data.areaName = input.areaName;

    if (input.nic !== undefined) {
      data.nicEncrypted = input.nic ? this.encryption.encrypt(input.nic, "nic") : null;
      data.nicHash = input.nic ? this.blindIndex.hashNic(input.nic) : null;
    }
    if (input.contactNumber !== undefined) {
      data.contactNumberEncrypted = input.contactNumber
        ? this.encryption.encrypt(input.contactNumber, "contactNumber")
        : null;
      data.phoneHash = input.contactNumber ? this.blindIndex.hashPhone(input.contactNumber) : null;
    }
    if (input.whatsappNumber !== undefined) {
      data.whatsappNumberEncrypted = this.encryption.encryptNullable(
        input.whatsappNumber,
        "whatsappNumber",
      );
    }
    if (input.monthlyIncome !== undefined) {
      data.monthlyIncomeEncrypted =
        input.monthlyIncome == null
          ? null
          : this.encryption.encrypt(String(input.monthlyIncome), "monthlyIncome");
    }
    if (input.medicalNotes !== undefined) {
      data.medicalNotesEncrypted = this.encryption.encryptNullable(
        input.medicalNotes,
        "medicalNotes",
      );
    }

    return data;
  }
}
