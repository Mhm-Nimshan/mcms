"use client";

import { useState } from "react";
import { SEPARATION_REASONS, type SeparationReason } from "@mcms/shared";
import type { DuplicateSearchResult } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

type Action = "VIEW_PERSON" | "LINK_TO_EXISTING_FAMILY" | "CREATE_NEW_HOUSEHOLD";

export function ExistingPersonModal({
  open,
  onOpenChange,
  result,
  onViewPerson,
  onLinkToExistingFamily,
  onCreateNewHousehold,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: DuplicateSearchResult;
  onViewPerson: () => void;
  onLinkToExistingFamily: () => void;
  onCreateNewHousehold: (separationReason: SeparationReason, separationNotes?: string) => void;
}) {
  const [action, setAction] = useState<Action>(
    result.currentFamily ? "LINK_TO_EXISTING_FAMILY" : "CREATE_NEW_HOUSEHOLD",
  );
  const [separationReason, setSeparationReason] = useState<SeparationReason>("SEPARATE_HOUSEHOLD");
  const [separationNotes, setSeparationNotes] = useState("");

  function handleContinue() {
    if (action === "VIEW_PERSON") onViewPerson();
    else if (action === "LINK_TO_EXISTING_FAMILY") onLinkToExistingFamily();
    else onCreateNewHousehold(separationReason, separationNotes || undefined);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Existing person found</DialogTitle>
          <DialogDescription>
            A person matching this NIC/phone number is already registered.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          <p className="font-medium">{result.person.fullName}</p>
          <p className="text-muted-foreground">NIC: {result.person.nic ?? "—"}</p>
          {result.currentFamily ? (
            <p className="mt-1">
              Belongs to <Badge variant="secondary">{result.currentFamily.registrationCode}</Badge>
            </p>
          ) : (
            <p className="mt-1 text-muted-foreground">Not currently linked to any family.</p>
          )}
        </div>

        <RadioGroup value={action} onValueChange={(v) => setAction(v as Action)} className="gap-3">
          <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 text-sm">
            <RadioGroupItem value="VIEW_PERSON" className="mt-0.5" />
            <div>
              <p className="font-medium">View person</p>
              <p className="text-muted-foreground">Open their profile without changing anything.</p>
            </div>
          </label>
          {result.currentFamily && (
            <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 text-sm">
              <RadioGroupItem value="LINK_TO_EXISTING_FAMILY" className="mt-0.5" />
              <div>
                <p className="font-medium">Link to existing family</p>
                <p className="text-muted-foreground">
                  This registration isn&apos;t needed — go to {result.currentFamily.registrationCode} instead.
                </p>
              </div>
            </label>
          )}
          <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 text-sm">
            <RadioGroupItem value="CREATE_NEW_HOUSEHOLD" className="mt-0.5" />
            <div className="w-full">
              <p className="font-medium">Create new household</p>
              <p className="text-muted-foreground">
                This person is starting a separate household (e.g. marriage, relocation).
              </p>
              {action === "CREATE_NEW_HOUSEHOLD" && (
                <div className="mt-3 space-y-2" onClick={(e) => e.stopPropagation()}>
                  <div>
                    <Label className="text-xs">Reason for separation</Label>
                    <Select
                      value={separationReason}
                      onValueChange={(v) => setSeparationReason(v as SeparationReason)}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SEPARATION_REASONS.map((reason) => (
                          <SelectItem key={reason} value={reason}>
                            {reason.replace(/_/g, " ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Notes (optional)</Label>
                    <Textarea
                      className="mt-1"
                      rows={2}
                      value={separationNotes}
                      onChange={(e) => setSeparationNotes(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          </label>
        </RadioGroup>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleContinue}>Continue</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
