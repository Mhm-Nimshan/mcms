import { isValidNic, isValidSriLankanPhone } from "@mcms/shared";
import type { PersonDraft } from "./wizard-types";

export function validatePersonDraft(draft: PersonDraft): Partial<Record<keyof PersonDraft, string>> {
  const errors: Partial<Record<keyof PersonDraft, string>> = {};
  if (!draft.fullName.trim() || draft.fullName.trim().length < 2) {
    errors.fullName = "Full name is required";
  }
  if (!draft.nic || !isValidNic(draft.nic)) {
    errors.nic = "Enter a valid NIC (9 digits + V/X, or 12 digits)";
  }
  if (!draft.dob) {
    errors.dob = "Date of birth is required";
  }
  if (!draft.contactNumber || !isValidSriLankanPhone(draft.contactNumber)) {
    errors.contactNumber = "Enter a valid Sri Lankan phone number";
  }
  return errors;
}

export function isPersonDraftValid(draft: PersonDraft): boolean {
  return Object.keys(validatePersonDraft(draft)).length === 0;
}
