import { WelfareCategory, WelfareSeverity } from "@prisma/client";
import { Exclude, Expose } from "class-transformer";
import { UNMASKED_SENSITIVE_DATA_ROLES } from "@mcms/shared";
import { MaskForRoles } from "../../../common/encryption/mask-for-roles.decorator";
import { maskText } from "../../../common/encryption/masking.util";

@Exclude()
export class WelfareRecordEntity {
  @Expose() id!: string;
  @Expose() familyId!: string;
  @Expose() personId!: string;
  @Expose() category!: WelfareCategory;
  @Expose() severity!: WelfareSeverity | null;
  @Expose() isActive!: boolean;
  @Expose() createdAt!: Date;

  @Expose()
  @MaskForRoles<string>(UNMASKED_SENSITIVE_DATA_ROLES, maskText)
  notes!: string | null;

  constructor(partial: Partial<WelfareRecordEntity>) {
    Object.assign(this, partial);
  }
}
