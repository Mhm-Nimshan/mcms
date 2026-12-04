"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Pencil, RotateCcw } from "lucide-react";
import type { Role } from "@mcms/shared";
import { useCurrentUser } from "@/hooks/use-auth";
import { useCashTransactions, useReverseCashTransaction } from "@/hooks/use-finance";
import { ApiError } from "@/lib/api-client";
import type { CashTransaction } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NewTransactionDialog } from "./new-transaction-dialog";
import { EditTransactionDialog, isTransactionEditable } from "./edit-transaction-dialog";
import { LEDGER_EDIT_ROLES, hasRole } from "@/lib/permissions";

const FINANCE_ROLES: Role[] = ["SUPER_ADMIN", "MOSQUE_ADMIN", "FINANCE_OFFICER"];
const PAGE_SIZE = 20;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

function statusVariant(status: CashTransaction["status"]) {
  if (status === "COMPLETED") return "success" as const;
  if (status === "CANCELLED") return "destructive" as const;
  return "secondary" as const;
}

export function TransactionsTab() {
  const { data: user } = useCurrentUser();
  const canManage = !!user && FINANCE_ROLES.includes(user.role);

  const [page, setPage] = useState(1);
  const [newOpen, setNewOpen] = useState(false);
  const [reverseTarget, setReverseTarget] = useState<CashTransaction | null>(null);
  const [editTarget, setEditTarget] = useState<CashTransaction | null>(null);
  const canEdit = hasRole(user?.role, LEDGER_EDIT_ROLES);

  const { data, isLoading } = useCashTransactions({ page, pageSize: PAGE_SIZE });
  const reverse = useReverseCashTransaction();

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const columnCount = canManage ? 7 : 6;

  async function handleReverse() {
    if (!reverseTarget) return;
    try {
      await reverse.mutateAsync(reverseTarget.id);
      toast.success("Transaction reversed");
      setReverseTarget(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to reverse transaction");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        {canManage && <Button onClick={() => setNewOpen(true)}>New transaction</Button>}
      </div>

      <Card>
        <CardContent className="p-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Debit account</TableHead>
                <TableHead>Credit account</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                {canManage && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={columnCount}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!isLoading && data?.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columnCount} className="py-8 text-center text-muted-foreground">
                    No transactions found.
                  </TableCell>
                </TableRow>
              )}
              {data?.items.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{new Date(t.date).toLocaleDateString()}</TableCell>
                  <TableCell>{t.description}</TableCell>
                  <TableCell>
                    {t.debitAccount ? `${t.debitAccount.name} (${t.debitAccount.code})` : "—"}
                  </TableCell>
                  <TableCell>
                    {t.creditAccount ? `${t.creditAccount.name} (${t.creditAccount.code})` : "—"}
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(t.amount)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(t.status)}>{t.status}</Badge>
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      {canEdit && isTransactionEditable(t) && (
                        <Button variant="ghost" size="sm" onClick={() => setEditTarget(t)}>
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                      )}
                      {t.status === "COMPLETED" && (
                        <Button variant="ghost" size="sm" onClick={() => setReverseTarget(t)}>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reverse
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {data && data.total > PAGE_SIZE && (
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {canManage && <NewTransactionDialog open={newOpen} onOpenChange={setNewOpen} />}
      {canEdit && (
        <EditTransactionDialog transaction={editTarget} onOpenChange={(open) => !open && setEditTarget(null)} />
      )}

      <Dialog open={!!reverseTarget} onOpenChange={(open) => !open && setReverseTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reverse transaction</DialogTitle>
            <DialogDescription>
              This posts a new offsetting entry and marks the original as reversed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {reverseTarget && (
            <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
              <p className="font-medium">{reverseTarget.description}</p>
              <p className="text-muted-foreground">{formatCurrency(reverseTarget.amount)}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setReverseTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReverse} disabled={reverse.isPending}>
              {reverse.isPending ? "Reversing…" : "Reverse"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
