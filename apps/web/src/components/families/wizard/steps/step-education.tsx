"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { EDUCATION_CATEGORIES, type EducationCategory } from "@mcms/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { memberLabel, type EducationDraft, type WizardState } from "../wizard-types";

let counter = 0;
function nextLocalId() {
  counter += 1;
  return `edu-${Date.now()}-${counter}`;
}

export function StepEducation({
  state,
  onNext,
  onBack,
}: {
  state: WizardState;
  onNext: (patch: Partial<WizardState>) => void;
  onBack: () => void;
}) {
  const [requirements, setRequirements] = useState<EducationDraft[]>(state.educationRequirements);
  const memberOptions = ["HEAD", ...state.members.map((m) => m.localId)];

  function addRequirement() {
    setRequirements((prev) => [
      ...prev,
      { localId: nextLocalId(), memberLocalId: "HEAD", category: "MADRASAH" },
    ]);
  }

  function update(localId: string, patch: Partial<EducationDraft>) {
    setRequirements((prev) => prev.map((r) => (r.localId === localId ? { ...r, ...patch } : r)));
  }

  function remove(localId: string) {
    setRequirements((prev) => prev.filter((r) => r.localId !== localId));
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Record any Madrasah, vocational training, higher studies, or self-employment grant needs
        for members of this household. Optional — skip if none apply.
      </p>

      {requirements.map((req) => (
        <Card key={req.localId}>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Member</Label>
                  <Select value={req.memberLocalId} onValueChange={(v) => update(req.localId, { memberLocalId: v })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {memberOptions.map((id) => (
                        <SelectItem key={id} value={id}>
                          {memberLabel(state, id)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Category</Label>
                  <Select
                    value={req.category}
                    onValueChange={(v) => update(req.localId, { category: v as EducationCategory })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EDUCATION_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(req.localId)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Requested amount (optional)</Label>
                <Input
                  type="number"
                  min={0}
                  className="mt-1"
                  value={req.requestedAmount ?? ""}
                  onChange={(e) =>
                    update(req.localId, {
                      requestedAmount: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
              </div>
              <div>
                <Label>Details (optional)</Label>
                <Textarea
                  className="mt-1"
                  rows={1}
                  value={req.details ?? ""}
                  onChange={(e) => update(req.localId, { details: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <Button type="button" variant="outline" onClick={addRequirement}>
        <Plus className="h-4 w-4" />
        Add education requirement
      </Button>

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" onClick={() => onNext({ educationRequirements: requirements })}>
          Continue
        </Button>
      </div>
    </div>
  );
}
