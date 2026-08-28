"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { WELFARE_CATEGORIES, WELFARE_SEVERITIES, type WelfareCategory, type WelfareSeverity } from "@mcms/shared";
import { Button } from "@/components/ui/button";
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
import { memberLabel, type WelfareDraft, type WizardState } from "../wizard-types";

let counter = 0;
function nextLocalId() {
  counter += 1;
  return `welfare-${Date.now()}-${counter}`;
}

export function StepWelfare({
  state,
  onNext,
  onBack,
}: {
  state: WizardState;
  onNext: (patch: Partial<WizardState>) => void;
  onBack: () => void;
}) {
  const [records, setRecords] = useState<WelfareDraft[]>(state.welfareRecords);
  const memberOptions = ["HEAD", ...state.members.map((m) => m.localId)];

  function addRecord() {
    setRecords((prev) => [
      ...prev,
      { localId: nextLocalId(), memberLocalId: "HEAD", category: "WIDOW" },
    ]);
  }

  function update(localId: string, patch: Partial<WelfareDraft>) {
    setRecords((prev) => prev.map((r) => (r.localId === localId ? { ...r, ...patch } : r)));
  }

  function remove(localId: string) {
    setRecords((prev) => prev.filter((r) => r.localId !== localId));
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Record any welfare needs or vulnerabilities — widowhood, disability, chronic illness, and
        similar sensitive circumstances. This information is encrypted and only visible to
        authorized roles. Optional — skip if none apply.
      </p>

      {records.map((rec) => (
        <Card key={rec.localId}>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="grid flex-1 gap-3 sm:grid-cols-3">
                <div>
                  <Label>Member</Label>
                  <Select value={rec.memberLocalId} onValueChange={(v) => update(rec.localId, { memberLocalId: v })}>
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
                    value={rec.category}
                    onValueChange={(v) => update(rec.localId, { category: v as WelfareCategory })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {WELFARE_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Severity (optional)</Label>
                  <Select
                    value={rec.severity ?? ""}
                    onValueChange={(v) => update(rec.localId, { severity: v as WelfareSeverity })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="—" />
                    </SelectTrigger>
                    <SelectContent>
                      {WELFARE_SEVERITIES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(rec.localId)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            <div>
              <Label>Notes (optional, sensitive)</Label>
              <Textarea
                className="mt-1"
                rows={2}
                value={rec.notes ?? ""}
                onChange={(e) => update(rec.localId, { notes: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>
      ))}

      <Button type="button" variant="outline" onClick={addRecord}>
        <Plus className="h-4 w-4" />
        Add welfare record
      </Button>

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" onClick={() => onNext({ welfareRecords: records })}>
          Continue
        </Button>
      </div>
    </div>
  );
}
