import { Gender, MaritalStatus } from "@prisma/client";
import { Exclude, Expose } from "class-transformer";
import { UNMASKED_FINANCIAL_DATA_ROLES, UNMASKED_SENSITIVE_DATA_ROLES } from "@mcms/shared";
import {
  MaskForRoles,
} from "../../../common/encryption/mask-for-roles.decorator";
import { maskAmount, maskNic, maskPhone, maskText } from "../../../common/encryption/masking.util";

/**
 * API-facing shape of a Person. Built from the Prisma result (whose `nic`,
 * `contactNumber`, etc. virtual fields are already plaintext, decrypted by
 * the field-encryption Prisma extension) — masking for the requester's role
 * happens at serialization time via RoleAwareSerializerInterceptor, driven
 * by the @MaskForRoles decorators below.
 */
@Exclude()
export class PersonEntity {
  @Expose() id!: string;
  @Expose() mosqueId!: string;
  @Expose() fullName!: string;
  @Expose() gender!: Gender;
  @Expose() dob!: Date | null;
  @Expose() maritalStatus!: MaritalStatus | null;
  @Expose() areaName!: string | null;
  @Expose() createdAt!: Date;
  @Expose() updatedAt!: Date;

  @Expose()
  @MaskForRoles<string>(UNMASKED_SENSITIVE_DATA_ROLES, maskNic)
  nic!: string | null;

  @Expose()
  @MaskForRoles<string>(UNMASKED_SENSITIVE_DATA_ROLES, maskPhone)
  contactNumber!: string | null;

  @Expose()
  @MaskForRoles<string>(UNMASKED_SENSITIVE_DATA_ROLES, maskPhone)
  whatsappNumber!: string | null;

  @Expose()
  @MaskForRoles<number>(UNMASKED_FINANCIAL_DATA_ROLES, maskAmount)
  monthlyIncome!: number | null;

  @Expose()
  @MaskForRoles<string>(UNMASKED_SENSITIVE_DATA_ROLES, maskText)
  medicalNotes!: string | null;

  constructor(partial: Partial<PersonEntity>) {
    Object.assign(this, partial);
  }
}
