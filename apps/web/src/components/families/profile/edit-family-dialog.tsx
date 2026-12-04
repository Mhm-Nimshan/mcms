"use client";

import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { HOME_OWNERSHIP_TYPES, UTILITY_TYPES } from "@mcms/shared";
import { useUpdateFamily } from "@/hooks/use-families";
import { useGnDivisions } from "@/hooks/use-gn-divisions";
import { ApiError } from "@/lib/api-client";
import type { FamilyProfile } from "@/lib/types";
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

interface FormState {
  notes: string;
  isActive: boolean;
  gnDivisionName: string;
  dsDivision: string;
  district: string;
  houseAddress: string;
  monthlyIncome: string;
  monthlyExpenditure: string;
  homeOwnership: string;
  utilities: string[];
  appliances: string;
}

function toForm(family: FamilyProfile): FormState {
  return {
    notes: family.notes ?? "",
    isActive: family.isActive,
    gnDivisionName: family.address?.gnDivisionName ?? "",
    dsDivision: family.address?.dsDivision ?? "",
    district: family.address?.district ?? "",
    houseAddress: family.address?.houseAddress ?? "",
    monthlyIncome: String(family.financials?.monthlyIncome ?? 0),
    monthlyExpenditure: String(family.financials?.monthlyExpenditure ?? 0),
    homeOwnership: family.financials?.homeOwnership ?? "OWN",
    utilities: family.financials?.utilities ?? [],
    appliances: (family.financials?.appliances ?? []).join(", "),
  };
}

/** Edits a registered family's details: status, notes, address and financials. */
export function EditFamilyDialog({ family }: { family: FamilyProfile }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(() => toForm(family));
  const { data: gnDivisions } = useGnDivisions();
  const update = useUpdateFamily(family.id);

  useEffect(() => {
    if (open) setForm(toForm(family));
  }, [open, family]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    const income = Number(form.monthlyIncome);
    const expenditure = Number(form.monthlyExpenditure);
    if (!(income >= 0) || !(expenditure >= 0)) {
      toast.error("Income and expenditure must be zero or more");
      return;
    }
    if (!form.gnDivisionName.trim() || !form.dsDivision.trim() || !form.district.trim() || !form.houseAddress.trim()) {
      toast.error("Please complete every address field");
      return;
    }
    try {
      await update.mutateAsync({
        notes: form.notes,
        isActive: form.isActive,
        address: {
          gnDivisionName: form.gnDivisionName.trim(),
          dsDivision: form.dsDivision.trim(),
          district: form.district.trim(),
          houseAddress: form.houseAddress.trim(),
        },
        financials: {
          monthlyIncome: income,
          monthlyExpenditure: expenditure,
          homeOwnership: form.homeOwnership,
          utilities: form.utilities,
          appliances: form.appliances
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
        },
      });
      toast.success("Family details updated");
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update family");
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Pencil className="h-3.5 w-3.5" />
        Edit details
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit family details</DialogTitle>
            <DialogDescription>
              Changes are saved to the audit history with the previous values.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <section className="space-y-3">
              <h3 className="text-sm font-medium">Address</h3>
              <div>
                <Label>GN Division</Label>
                <Input
                  className="mt-1"
                  list="edit-gn-division-suggestions"
                  value={form.gnDivisionName}
                  onChange={(e) => set("gnDivisionName", e.target.value)}
                />
                <datalist id="edit-gn-division-suggestions">
                  {gnDivisions?.map((d) => (
                    <option key={d.id} value={d.name} />
                  ))}
                </datalist>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>DS Division</Label>
                  <Input className="mt-1" value={form.dsDivision} onChange={(e) => set("dsDivision", e.target.value)} />
                </div>
                <div>
                  <Label>District</Label>
                  <Input className="mt-1" value={form.district} onChange={(e) => set("district", e.target.value)} />
                </div>
              </div>
              <div>
                <Label>House address</Label>
                <Textarea
                  className="mt-1"
                  rows={2}
                  value={form.houseAddress}
                  onChange={(e) => set("houseAddress", e.target.value)}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-medium">Financials &amp; housing</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Monthly income (LKR)</Label>
                  <Input
                    className="mt-1"
                    type="number"
                    min={0}
                    value={form.monthlyIncome}
                    onChange={(e) => set("monthlyIncome", e.target.value)}
                  />
                </div>
                <div>
                  <Label>Monthly expenditure (LKR)</Label>
                  <Input
                    className="mt-1"
                    type="number"
                    min={0}
                    value={form.monthlyExpenditure}
                    onChange={(e) => set("monthlyExpenditure", e.target.value)}
                  />
                </div>
              </div>
              <div className="max-w-xs">
                <Label>Home ownership</Label>
                <Select value={form.homeOwnership} onValueChange={(v) => set("homeOwnership", v)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOME_OWNERSHIP_TYPES.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Utilities</Label>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {UTILITY_TYPES.map((u) => (
                    <label key={u} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={form.utilities.includes(u)}
                        onCheckedChange={(checked) =>
                          set(
                            "utilities",
                            checked === true ? [...form.utilities, u] : form.utilities.filter((x) => x !== u),
                          )
                        }
                      />
                      {u.replace(/_/g, " ")}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <Label>Appliances (comma separated)</Label>
                <Input
                  className="mt-1"
                  placeholder="Fridge, Television, Washing machine"
                  value={form.appliances}
                  onChange={(e) => set("appliances", e.target.value)}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-medium">Status &amp; notes</h3>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={form.isActive} onCheckedChange={(v) => set("isActive", v === true)} />
                Family is active
              </label>
              <Textarea rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
            </section>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={update.isPending}>
              {update.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
