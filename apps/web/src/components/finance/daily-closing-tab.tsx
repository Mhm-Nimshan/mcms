"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { Role } from "@mcms/shared";
import { useCurrentUser } from "@/hooks/use-auth";
import { useCreateDailyClosing, useDailyClosings } from "@/hooks/use-finance";
import { ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const FINANCE_ROLES: Role[] = ["SUPER_ADMIN", "MOSQUE_ADMIN", "FINANCE_OFFICER"];

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function DailyClosingTab() {
  const { data: user } = useCurrentUser();
  const canManage = !!user && FINANCE_ROLES.includes(user.role);

  const [notes, setNotes] = useState("");
  const { data: closings, isLoading } = useDailyClosings({});
  const createClosing = useCreateDailyClosing();

  async function handleClose() {
    try {
      const result = await createClosing.mutateAsync({ date: todayIso(), notes: notes || undefined });
      toast.success(
        `Closed ${new Date(result.date).toLocaleDateString()} — opening ${formatCurrency(
          result.openingBalance,
        )}, receipts ${formatCurrency(result.totalReceipts)}, payments ${formatCurrency(
          result.totalPayments,
        )}, closing ${formatCurrency(result.closingBalance)}`,
      );
      setNotes("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to close the day");
    }
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <Card>
          <CardContent className="flex flex-wrap items-end gap-3 p-4">
            <div className="min-w-[200px] flex-1">
              <Label className="text-xs">Notes (optional)</Label>
              <Input
                className="mt-1"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any notes for today's closing"
              />
            </div>
            <Button onClick={handleClose} disabled={createClosing.isPending}>
              {createClosing.isPending ? "Closing…" : "Close today"}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Opening</TableHead>
                <TableHead className="text-right">Receipts</TableHead>
                <TableHead className="text-right">Payments</TableHead>
                <TableHead className="text-right">Closing</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!isLoading && closings?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    No cash closings recorded yet.
                  </TableCell>
                </TableRow>
              )}
              {closings?.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{new Date(c.date).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">{formatCurrency(c.openingBalance)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(c.totalReceipts)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(c.totalPayments)}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(c.closingBalance)}</TableCell>
                  <TableCell>
                    <Badge variant={c.isLocked ? "secondary" : "outline"}>
                      {c.isLocked ? "Locked" : "Open"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
