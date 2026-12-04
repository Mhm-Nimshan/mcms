"use client";

import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { useUpdatePerson } from "@/hooks/use-persons";
import { ApiError } from "@/lib/api-client";
import type { PersonResponse } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PersonFormFields } from "../wizard/person-form-fields";
import type { PersonDraft } from "../wizard/wizard-types";
import { validatePersonDraft } from "../wizard/wizard-validation";

function toDraft(person: PersonResponse): PersonDraft {
  return {
    fullName: person.fullName,
    nic: person.nic ?? "",
    gender: person.gender,
    dob: person.dob ? person.dob.slice(0, 10) : "",
    maritalStatus: person.maritalStatus ?? undefined,
    areaName: person.areaName ?? "",
    contactNumber: person.contactNumber ?? "",
    whatsappNumber: person.whatsappNumber ?? "",
    monthlyIncome: person.monthlyIncome == null ? undefined : Number(person.monthlyIncome),
    medicalNotes: person.medicalNotes ?? "",
  };
}

/** Edit button + dialog for one family member's person record. The head of
 * household keeps NIC and contact number mandatory; other members don't. */
export function EditPersonDialog({ person, isHead }: { person: PersonResponse; isHead: boolean }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<PersonDraft>(() => toDraft(person));
  const [errors, setErrors] = useState<ReturnType<typeof validatePersonDraft>>({});
  const update = useUpdatePerson();

  useEffect(() => {
    if (open) {
      setDraft(toDraft(person));
      setErrors({});
    }
  }, [open, person]);

  async function handleSave() {
    const validation = validatePersonDraft(draft, isHead ? "head" : "member");
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    try {
      await update.mutateAsync({
        id: person.id,
        fullName: draft.fullName.trim(),
        gender: draft.gender,
        nic: draft.nic.trim() || null,
        dob: draft.dob || null,
        maritalStatus: draft.maritalStatus ?? null,
        areaName: draft.areaName?.trim() || null,
        contactNumber: draft.contactNumber.trim() || null,
        whatsappNumber: draft.whatsappNumber?.trim() || null,
        monthlyIncome: draft.monthlyIncome ?? null,
        medicalNotes: draft.medicalNotes?.trim() || null,
      });
      toast.success(`${draft.fullName.trim()} updated`);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update person");
    }
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} aria-label={`Edit ${person.fullName}`}>
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit {person.fullName}</DialogTitle>
            <DialogDescription>
              {isHead
                ? "Head of household: NIC and contact number are required."
                : "Only name and gender are required."}
            </DialogDescription>
          </DialogHeader>

          <PersonFormFields value={draft} onChange={setDraft} errors={errors} role={isHead ? "head" : "member"} />

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={update.isPending}>
              {update.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
