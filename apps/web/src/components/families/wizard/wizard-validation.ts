import { isValidNic, isValidSriLankanPhone } from "@mcms/shared";
import type { PersonDraft } from "./wizard-types";

/** `head` (default): NIC and contact number are mandatory.
 * `member`: only full name (+ gender, which always has a value) are mandatory;
 * NIC / contact number are validated for format only when filled in. */
export function validatePersonDraft(
  draft: PersonDraft,
  role: "head" | "member" = "head",
): Partial<Record<keyof PersonDraft, string>> {
  const errors: Partial<Record<keyof PersonDraft, string>> = {};
  const nic = draft.nic.trim();
  const phone = draft.contactNumber.trim();
  if (!draft.fullName.trim() || draft.fullName.trim().length < 2) {
    errors.fullName = "Full name is required";
  }
  if (role === "head" ? !nic || !isValidNic(nic) : nic && !isValidNic(nic)) {
    errors.nic = "Enter a valid NIC (9 digits + V/X, or 12 digits)";
  }
  if (role === "head" ? !phone || !isValidSriLankanPhone(phone) : phone && !isValidSriLankanPhone(phone)) {
    errors.contactNumber = "Enter a valid Sri Lankan phone number";
  }
  return errors;
}

export function isPersonDraftValid(draft: PersonDraft, role: "head" | "member" = "head"): boolean {
  return Object.keys(validatePersonDraft(draft, role)).length === 0;
}
