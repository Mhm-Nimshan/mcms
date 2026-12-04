"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAccounts, useUpdateCashTransaction } from "@/hooks/use-finance";
import { ApiError } from "@/lib/api-client";
import type { CashTransaction } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Whether a transaction can be edited directly (manual, completed entries only). */
export function isTransactionEditable(t: CashTransaction): boolean {
  return t.status === "COMPLETED" && !t.reversalOfId && !t.collectionPaymentId;
}

export function EditTransactionDialog({
  transaction,
  onOpenChange,
}: {
  transaction: CashTransaction | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: accounts } = useAccounts();
  const update = useUpdateCashTransaction();
  const [debit, setDebit] = useState("");
  const [credit, setCredit] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [internal, setInternal] = useState(false);

  useEffect(() => {
    if (!transaction) return;
    setDebit(transaction.debitAccountId);
    setCredit(transaction.creditAccountId);
    setAmount(String(transaction.amount));
    setDate(transaction.date.slice(0, 10));
    setDescription(transaction.description);
    setInternal(transaction.isInternalTransfer);
  }, [transaction]);

  async function handleSave() {
    if (!transaction) return;
    const value = Number(amount);
    if (!(value > 0)) {
      toast.error("Amount must be greater than zero");
      return;
    }
    if (debit === credit) {
      toast.error("Debit and credit accounts must differ");
      return;
    }
    if (!description.trim()) {
      toast.error("Description is required");
      return;
    }
    try {
      await update.mutateAsync({
        id: transaction.id,
        debitAccountId: debit,
        creditAccountId: credit,
        amount: value,
        description: description.trim(),
        isInternalTransfer: internal,
        // Only send the date when it was changed, so the time of day is kept.
        ...(date && date !== transaction.date.slice(0, 10)
          ? { date: new Date(`${date}T12:00:00Z`).toISOString() }
          : {}),
      });
      toast.success("Transaction updated");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update transaction");
    }
  }

  const accountSelect = (value: string, onChange: (v: string) => void) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="mt-1">
        <SelectValue placeholder="Select account" />
      </SelectTrigger>
      <SelectContent>
        {accounts?.map((a) => (
          <SelectItem key={a.id} value={a.id}>
            {a.name} ({a.code})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <Dialog open={!!transaction} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit transaction</DialogTitle>
          <DialogDescription>
            The change is recorded in the audit history. Entries on a closed day can only be edited by a Super
            Admin.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Debit account</Label>
            {accountSelect(debit, setDebit)}
          </div>
          <div>
            <Label>Credit account</Label>
            {accountSelect(credit, setCredit)}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Amount (LKR)</Label>
              <Input
                className="mt-1"
                type="number"
                min={0}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div>
              <Label>Date</Label>
              <Input className="mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea className="mt-1" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={internal} onCheckedChange={(v) => setInternal(v === true)} />
            Internal transfer (excluded from income/expense totals)
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={update.isPending}>
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
