"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { HOME_OWNERSHIP_TYPES, UTILITY_TYPES, type HomeOwnershipType, type UtilityType } from "@mcms/shared";
import { useFamilyUtilitiesReport } from "@/hooks/use-family-report";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const PAGE_SIZE = 20;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

export function FamilyUtilitiesReport() {
  const [utilities, setUtilities] = useState<UtilityType[]>([]);
  const [applianceInput, setApplianceInput] = useState("");
  const [appliances, setAppliances] = useState<string[]>([]);
  const [homeOwnership, setHomeOwnership] = useState<HomeOwnershipType | "ALL">("ALL");
  const [page, setPage] = useState(1);

  const reportQuery = useFamilyUtilitiesReport({
    utilities: utilities.length > 0 ? utilities : undefined,
    appliances: appliances.length > 0 ? appliances : undefined,
    homeOwnership: homeOwnership === "ALL" ? undefined : homeOwnership,
    page,
    pageSize: PAGE_SIZE,
  });

  function toggleUtility(utility: UtilityType, checked: boolean) {
    setUtilities((current) => (checked ? [...current, utility] : current.filter((u) => u !== utility)));
    setPage(1);
  }

  function addAppliance() {
    const value = applianceInput.trim();
    if (!value || appliances.includes(value)) return;
    setAppliances((current) => [...current, value]);
    setApplianceInput("");
    setPage(1);
  }

  function removeAppliance(value: string) {
    setAppliances((current) => current.filter((a) => a !== value));
    setPage(1);
  }

  const totalPages = reportQuery.data ? Math.max(1, Math.ceil(reportQuery.data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label className="text-xs text-muted-foreground">Utilities (must have all selected)</Label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {UTILITY_TYPES.map((utility) => (
                <label key={utility} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={utilities.includes(utility)}
                    onCheckedChange={(checked) => toggleUtility(utility, checked === true)}
                  />
                  {utility}
                </label>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Home ownership</Label>
            <Select
              value={homeOwnership}
              onValueChange={(value) => {
                setHomeOwnership(value as HomeOwnershipType | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Any</SelectItem>
                {HOME_OWNERSHIP_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Appliances (must have all matching)</Label>
            <div className="mt-2 flex gap-2">
              <Input
                value={applianceInput}
                onChange={(e) => setApplianceInput(e.target.value)}
                placeholder="e.g. Refrigerator"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addAppliance();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={addAppliance}>
                Add
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {appliances.map((a) => (
                <Badge key={a} variant="secondary" className="gap-1">
                  {a}
                  <button type="button" onClick={() => removeAppliance(a)}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <p className="mb-3 text-sm text-muted-foreground">
            {reportQuery.data ? `${reportQuery.data.total} matching famil${reportQuery.data.total === 1 ? "y" : "ies"}` : "Loading…"}
          </p>

          {reportQuery.isLoading &&
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="mb-2 h-8 w-full" />)}

          {!reportQuery.isLoading && reportQuery.data?.items.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No families match these filters.</p>
          )}

          {!reportQuery.isLoading && (reportQuery.data?.items.length ?? 0) > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Family</TableHead>
                  <TableHead>GN Division</TableHead>
                  <TableHead>Home ownership</TableHead>
                  <TableHead>Monthly income</TableHead>
                  <TableHead>Utilities</TableHead>
                  <TableHead>Appliances</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reportQuery.data?.items.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <Link href={`/families/${row.id}`} className="text-primary hover:underline">
                        {row.registrationCode}
                      </Link>
                      {row.headName && <div className="text-xs text-muted-foreground">{row.headName}</div>}
                    </TableCell>
                    <TableCell>{row.gnDivisionName ?? "—"}</TableCell>
                    <TableCell>{row.homeOwnership?.replace(/_/g, " ") ?? "—"}</TableCell>
                    <TableCell>{row.monthlyIncome !== null ? formatCurrency(row.monthlyIncome) : "—"}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {row.utilities.length === 0 && <span className="text-muted-foreground">—</span>}
                        {row.utilities.map((u) => (
                          <Badge key={u} variant="outline">
                            {u}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {row.appliances.length === 0 && <span className="text-muted-foreground">—</span>}
                        {row.appliances.map((a, i) => (
                          <Badge key={`${a}-${i}`} variant="secondary">
                            {a}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {reportQuery.data && reportQuery.data.total > PAGE_SIZE && (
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
    </div>
  );
}
