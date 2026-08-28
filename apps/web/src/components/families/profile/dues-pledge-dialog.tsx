"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { duesPledgeSchema } from "@mcms/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUpsertDuesPledge } from "@/hooks/use-dues";
import type { DuesPledge } from "@/lib/types";

function currentMonthValue(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function DuesPledgeDialog({
  open,
  onOpenChange,
  familyId,
  collectionTypeId,
  collectionTypeName,
  existingPledge,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  familyId: string;
  collectionTypeId: string;
  collectionTypeName: string;
  existingPledge?: DuesPledge;
}) {
  const upsertPledge = useUpsertDuesPledge();
  const [amount, setAmount] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(currentMonthValue());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setAmount(existingPledge ? String(existingPledge.monthlyAmount) : "");
    setEffectiveFrom(existingPledge ? existingPledge.effectiveFrom.slice(0, 7) : currentMonthValue());
    setError(null);
  }, [open, existingPledge]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = duesPledgeSchema.safeParse({
      familyId,
      collectionTypeId,
      monthlyAmount: amount,
      effectiveFrom: `${effectiveFrom}-01`,
      isActive: true,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    upsertPledge.mutate(parsed.data, {
      onSuccess: () => {
        toast.success(`${collectionTypeName} pledge saved`);
        onOpenChange(false);
      },
      onError: (err) => setError(err instanceof Error ? err.message : "Failed to save pledge"),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {existingPledge ? "Edit" : "Set"} {collectionTypeName} pledge
          </DialogTitle>
          <DialogDescription>The amount this family has agreed to pay each month.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Monthly amount (LKR)</Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Effective from</Label>
            <Input type="month" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={upsertPledge.isPending}>
              {upsertPledge.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
