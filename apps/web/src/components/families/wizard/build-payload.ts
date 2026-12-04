import { familyRegistrationSchema, type FamilyRegistrationInput } from "@mcms/shared";
import type { PersonDraft, WizardState } from "./wizard-types";

function personDraftToInput(draft: PersonDraft) {
  return {
    fullName: draft.fullName,
    nic: draft.nic.trim() || undefined,
    gender: draft.gender,
    dob: draft.dob || undefined,
    maritalStatus: draft.maritalStatus,
    areaName: draft.areaName || undefined,
    contactNumber: draft.contactNumber.trim() || undefined,
    whatsappNumber: draft.whatsappNumber || undefined,
    monthlyIncome: draft.monthlyIncome,
    medicalNotes: draft.medicalNotes || undefined,
  };
}

/** Converts the wizard's editable draft state into the shape the backend
 * expects, validating it through the same Zod schema the API's DTOs mirror
 * — this is the final client-side gate before submit (the backend's own
 * class-validator DTOs remain the real authority regardless). */
export function buildRegistrationPayload(state: WizardState): FamilyRegistrationInput {
  if (!state.headOfHousehold) throw new Error("Head of household is required");
  if (!state.address) throw new Error("Address is required");
  if (!state.financials) throw new Error("Financials are required");

  const raw = {
    headOfHousehold:
      state.headOfHousehold.mode === "EXISTING"
        ? { mode: "EXISTING" as const, personId: state.headOfHousehold.personId }
        : { mode: "NEW" as const, person: personDraftToInput(state.headOfHousehold.person) },
    separationReason: state.separationReason,
    separationNotes: state.separationNotes,
    address: state.address,
    financials: state.financials,
    members: state.members.map((m) => ({
      localId: m.localId,
      ref:
        m.ref.mode === "EXISTING"
          ? { mode: "EXISTING" as const, personId: m.ref.personId }
          : { mode: "NEW" as const, person: personDraftToInput(m.ref.person) },
      relationship: m.relationship,
    })),
    educationRequirements: state.educationRequirements.map((e) => ({
      memberLocalId: e.memberLocalId,
      category: e.category,
      details: e.details,
      requestedAmount: e.requestedAmount,
    })),
    welfareRecords: state.welfareRecords.map((w) => ({
      memberLocalId: w.memberLocalId,
      category: w.category,
      severity: w.severity,
      notes: w.notes,
    })),
    documents: state.documents.map((d) => ({
      documentId: d.documentId,
      category: d.category,
      description: d.description,
    })),
    notes: state.notes,
    confirmed: true as const,
  };

  return familyRegistrationSchema.parse(raw);
}
