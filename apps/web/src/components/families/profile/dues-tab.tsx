"use client";

import { useMemo, useState } from "react";
import { useCurrentUser } from "@/hooks/use-auth";
import { useCollectionTypes } from "@/hooks/use-collections";
import { useDuesLedger, useFamilyDuesPledges } from "@/hooks/use-dues";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DuesPledgeDialog } from "./dues-pledge-dialog";
import type { DuesMonthStatus } from "@/lib/types";

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const MANAGE_ROLES = new Set(["SUPER_ADMIN", "MOSQUE_ADMIN", "REGISTRATION_OFFICER", "FINANCE_OFFICER"]);

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

function statusVariant(status: DuesMonthStatus): "success" | "warning" | "destructive" | "secondary" | "outline" {
  switch (status) {
    case "PAID":
      return "success";
    case "PARTIAL":
      return "warning";
    case "PENDING":
      return "destructive";
    case "OVERPAID":
      return "secondary";
    default:
      return "outline";
  }
}

function statusLabel(status: DuesMonthStatus) {
  switch (status) {
    case "PAID":
      return "Paid";
    case "PARTIAL":
      return "Partial";
    case "PENDING":
      return "Pending";
    case "OVERPAID":
      return "Overpaid";
    default:
      return "—";
  }
}

export function DuesTab({ familyId }: { familyId: string }) {
  const { data: currentUser } = useCurrentUser();
  const canManage = !!currentUser && MANAGE_ROLES.has(currentUser.role);

  const collectionTypesQuery = useCollectionTypes();
  const [collectionTypeId, setCollectionTypeId] = useState<string>("");
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [dialogOpen, setDialogOpen] = useState(false);

  const activeTypes = useMemo(
    () => collectionTypesQuery.data?.filter((t) => t.isActive) ?? [],
    [collectionTypesQuery.data],
  );
  const effectiveTypeId =
    collectionTypeId || activeTypes.find((t) => t.code === "PALLI_VARI")?.id || activeTypes[0]?.id || "";

  const pledgesQuery = useFamilyDuesPledges(familyId);
  const ledgerQuery = useDuesLedger({ collectionTypeId: effectiveTypeId || undefined, year, familyId });

  const selectedType = activeTypes.find((t) => t.id === effectiveTypeId);
  const existingPledge = pledgesQuery.data?.find((p) => p.collectionTypeId === effectiveTypeId);
  const ledgerRow = ledgerQuery.data?.[0];

  if (collectionTypesQuery.isLoading) return <Skeleton className="h-40 w-full" />;

  if (activeTypes.length === 0) {
    return <p className="text-sm text-muted-foreground">No collection types configured yet.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-56 space-y-1.5">
          <Label className="text-xs text-muted-foreground">Collection type</Label>
          <Select value={effectiveTypeId} onValueChange={setCollectionTypeId}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {activeTypes.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-28 space-y-1.5">
          <Label className="text-xs text-muted-foreground">Year</Label>
          <Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value) || year)} />
        </div>
        {canManage && selectedType && (
          <Button variant="outline" onClick={() => setDialogOpen(true)}>
            {existingPledge ? "Edit pledge" : "Set pledge"}
          </Button>
        )}
      </div>

      {!existingPledge ? (
        <p className="text-sm text-muted-foreground">
          No {selectedType?.name ?? "collection"} pledge set for this family yet.
        </p>
      ) : ledgerQuery.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : ledgerRow ? (
        <Card>
          <CardContent className="space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                Agreed monthly amount:{" "}
                <span className="font-semibold">{formatCurrency(ledgerRow.monthlyAmount)}</span>
              </span>
              <span className="text-muted-foreground">
                Effective from{" "}
                {new Date(ledgerRow.effectiveFrom).toLocaleDateString("en-LK", {
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {ledgerRow.months.map((m) => (
                <div key={m.month} className="rounded-md border border-border p-2 text-center text-sm">
                  <p className="font-medium">{MONTH_LABELS[m.month - 1]}</p>
                  <Badge variant={statusVariant(m.status)} className="mt-1">
                    {statusLabel(m.status)}
                  </Badge>
                  {m.status !== "NOT_APPLICABLE" && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatCurrency(m.paid)} / {formatCurrency(m.expected)}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-end gap-6 border-t border-border pt-3 text-sm">
              <span>
                Year expected: <span className="font-medium">{formatCurrency(ledgerRow.yearExpected)}</span>
              </span>
              <span>
                Year paid: <span className="font-medium">{formatCurrency(ledgerRow.yearPaid)}</span>
              </span>
              <span>
                Year pending:{" "}
                <span className="font-semibold text-destructive">{formatCurrency(ledgerRow.yearPending)}</span>
              </span>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {selectedType && (
        <DuesPledgeDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          familyId={familyId}
          collectionTypeId={selectedType.id}
          collectionTypeName={selectedType.name}
          existingPledge={existingPledge}
        />
      )}
    </div>
  );
}
