"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MemberRow } from "../member-row";
import { emptyPersonDraft } from "../person-form-fields";
import { validatePersonDraft } from "../wizard-validation";
import type { MemberDraft, WizardState } from "../wizard-types";

let counter = 0;
function nextLocalId() {
  counter += 1;
  return `member-${Date.now()}-${counter}`;
}

export function StepMembers({
  state,
  onNext,
  onBack,
}: {
  state: WizardState;
  onNext: (patch: Partial<WizardState>) => void;
  onBack: () => void;
}) {
  const [members, setMembers] = useState<MemberDraft[]>(state.members);

  function addMember() {
    setMembers((prev) => [
      ...prev,
      { localId: nextLocalId(), ref: { mode: "NEW", person: emptyPersonDraft() }, relationship: "SON" },
    ]);
  }

  function updateMember(localId: string, next: MemberDraft) {
    setMembers((prev) => prev.map((m) => (m.localId === localId ? next : m)));
  }

  function removeMember(localId: string) {
    setMembers((prev) => prev.filter((m) => m.localId !== localId));
  }

  function handleContinue() {
    for (const member of members) {
      if (member.ref.mode === "NEW") {
        const errors = validatePersonDraft(member.ref.person, "member");
        if (Object.keys(errors).length > 0) {
          toast.error(`Please complete all required fields for ${member.ref.person.fullName || "a new member"}`);
          return;
        }
      }
    }
    onNext({ members });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Add other members of this household. You can attach an existing person already in the
        system, or register someone new.
      </p>

      {members.map((member) => (
        <MemberRow
          key={member.localId}
          member={member}
          onChange={(next) => updateMember(member.localId, next)}
          onRemove={() => removeMember(member.localId)}
        />
      ))}

      <Button type="button" variant="outline" onClick={addMember}>
        <UserPlus className="h-4 w-4" />
        Add member
      </Button>

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" onClick={handleContinue}>
          Continue
        </Button>
      </div>
    </div>
  );
}
