"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PAYMENT_METHODS } from "@mcms/shared";
import { useCollectionTypes, useUpdateCollectionPayment } from "@/hooks/use-collections";
import { ApiError } from "@/lib/api-client";
import type { CollectionPayment } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Admin correction of a completed payment. The linked ledger entry follows
 * automatically; the change is recorded in the audit history. */
export function EditPaymentDialog({
  payment,
  onOpenChange,
}: {
  payment: CollectionPayment | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: types } = useCollectionTypes();
  const update = useUpdateCollectionPayment();
  const [typeId, setTypeId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!payment) return;
    setTypeId(payment.collectionTypeId);
    setAmount(String(payment.amount));
    setMethod(payment.paymentMethod);
    setDate(payment.paidAt.slice(0, 10));
    setNotes(payment.notes ?? "");
  }, [payment]);

  async function handleSave() {
    if (!payment) return;
    const value = Number(amount);
    if (!(value > 0)) {
      toast.error("Amount must be greater than zero");
      return;
    }
    try {
      await update.mutateAsync({
        id: payment.id,
        collectionTypeId: typeId,
        amount: value,
        paymentMethod: method,
        // Only send the date when it was changed, so the time of day is kept.
        ...(date && date !== payment.paidAt.slice(0, 10) ? { paidAt: new Date(`${date}T12:00:00Z`).toISOString() } : {}),
        notes,
      });
      toast.success("Payment updated");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update payment");
    }
  }

  return (
    <Dialog open={!!payment} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit payment</DialogTitle>
          <DialogDescription>
            {payment?.receipt ? `Receipt ${payment.receipt.receiptNumber}. ` : ""}
            The ledger entry is updated to match, and the change is audited.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Collection type</Label>
            <Select value={typeId} onValueChange={setTypeId}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {types?.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
              <Label>Payment method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="max-w-xs">
            <Label>Date paid</Label>
            <Input className="mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea className="mt-1" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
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
