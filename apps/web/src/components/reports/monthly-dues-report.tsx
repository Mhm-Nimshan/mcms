"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCollectionTypes } from "@/hooks/use-collections";
import { useDuesLedger } from "@/hooks/use-dues";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DuesMonthStatus } from "@/lib/types";

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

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

function statusShortLabel(status: DuesMonthStatus) {
  switch (status) {
    case "PAID":
      return "Paid";
    case "PARTIAL":
      return "½";
    case "PENDING":
      return "Due";
    case "OVERPAID":
      return "+";
    default:
      return "—";
  }
}

export function MonthlyDuesReport() {
  const collectionTypesQuery = useCollectionTypes();
  const [collectionTypeId, setCollectionTypeId] = useState("");
  const [year, setYear] = useState(() => new Date().getFullYear());

  const activeTypes = useMemo(
    () => collectionTypesQuery.data?.filter((t) => t.isActive) ?? [],
    [collectionTypesQuery.data],
  );

  useEffect(() => {
    if (!collectionTypeId && activeTypes.length > 0) {
      setCollectionTypeId(activeTypes.find((t) => t.code === "PALLI_VARI")?.id ?? activeTypes[0].id);
    }
  }, [collectionTypeId, activeTypes]);

  const ledgerQuery = useDuesLedger({ collectionTypeId: collectionTypeId || undefined, year });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-56 space-y-1.5">
          <Label className="text-xs text-muted-foreground">Collection type</Label>
          <Select value={collectionTypeId} onValueChange={setCollectionTypeId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a collection type" />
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
      </div>

      <Card>
        <CardContent className="p-4">
          {ledgerQuery.isLoading && <Skeleton className="h-40 w-full" />}

          {!ledgerQuery.isLoading && (ledgerQuery.data?.length ?? 0) === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No families have a pledge set for this collection type yet — set one from a family's profile
              (Dues tab).
            </p>
          )}

          {!ledgerQuery.isLoading && (ledgerQuery.data?.length ?? 0) > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Family</TableHead>
                  <TableHead>Monthly</TableHead>
                  {MONTH_LABELS.map((m) => (
                    <TableHead key={m} className="text-center">
                      {m}
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Year paid</TableHead>
                  <TableHead className="text-right">Year pending</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledgerQuery.data?.map((row) => (
                  <TableRow key={row.familyId}>
                    <TableCell>
                      <Link href={`/families/${row.familyId}`} className="text-primary hover:underline">
                        {row.registrationCode}
                      </Link>
                      {row.headName && <div className="text-xs text-muted-foreground">{row.headName}</div>}
                    </TableCell>
                    <TableCell>{formatCurrency(row.monthlyAmount)}</TableCell>
                    {row.months.map((m) => (
                      <TableCell key={m.month} className="text-center">
                        <Badge
                          variant={statusVariant(m.status)}
                          title={m.status === "NOT_APPLICABLE" ? undefined : `${formatCurrency(m.paid)} / ${formatCurrency(m.expected)}`}
                        >
                          {statusShortLabel(m.status)}
                        </Badge>
                      </TableCell>
                    ))}
                    <TableCell className="text-right font-medium">{formatCurrency(row.yearPaid)}</TableCell>
                    <TableCell className="text-right font-medium text-destructive">
                      {formatCurrency(row.yearPending)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
