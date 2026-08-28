"use client";

import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import {
  familyFinancialsSchema,
  HOME_OWNERSHIP_TYPES,
  UTILITY_TYPES,
  type FamilyFinancialsInput,
} from "@mcms/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import type { WizardState } from "../wizard-types";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

// @hookform/resolvers@5's zodResolver return type doesn't line up with an
// explicit `useForm<T>` generic once the schema has a `.default()` field
// (its input/output types differ) — a version mismatch between this repo's
// zod@3 and @hookform/resolvers@5, also worked around the same way in
// collections/page.tsx and the finance dialogs. Cast through `unknown`
// rather than fight the generics; zodResolver still validates against the
// real schema at runtime, only the static type is reconciled here.
function asResolver<T extends Record<string, unknown>>(resolver: unknown): Resolver<T> {
  return resolver as unknown as Resolver<T>;
}

export function StepFinancials({
  state,
  onNext,
  onBack,
}: {
  state: WizardState;
  onNext: (patch: Partial<WizardState>) => void;
  onBack: () => void;
}) {
  const [appliance, setAppliance] = useState("");
  const form = useForm<FamilyFinancialsInput>({
    resolver: asResolver<FamilyFinancialsInput>(zodResolver(familyFinancialsSchema)),
    defaultValues: state.financials ?? {
      monthlyIncome: 0,
      monthlyExpenditure: 0,
      homeOwnership: "OWN",
      utilities: [],
      appliances: [],
    },
  });

  const income = form.watch("monthlyIncome") || 0;
  const expenditure = form.watch("monthlyExpenditure") || 0;
  const utilities = form.watch("utilities") || [];
  const appliances = form.watch("appliances") || [];

  function toggleUtility(utility: string, checked: boolean) {
    const current = form.getValues("utilities") || [];
    form.setValue(
      "utilities",
      checked ? [...current, utility as never] : current.filter((u) => u !== utility),
    );
  }

  function addAppliance() {
    if (!appliance.trim()) return;
    form.setValue("appliances", [...appliances, appliance.trim()]);
    setAppliance("");
  }

  function removeAppliance(index: number) {
    form.setValue(
      "appliances",
      appliances.filter((_, i) => i !== index),
    );
  }

  function onSubmit(values: FamilyFinancialsInput) {
    onNext({ financials: values });
  }

  return (
    <Card>
      <CardContent className="p-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="monthlyIncome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly income (LKR)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="monthlyExpenditure"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly expenditure (LKR)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
              Estimated disposable income:{" "}
              <span className="font-semibold">{formatCurrency(income - expenditure)}</span>
            </div>

            <FormField
              control={form.control}
              name="homeOwnership"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Home ownership</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {HOME_OWNERSHIP_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <Label>Basic utilities available</Label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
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
              <Label>Household appliances</Label>
              <div className="mt-2 flex gap-2">
                <Input
                  value={appliance}
                  onChange={(e) => setAppliance(e.target.value)}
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
                {appliances.map((item, index) => (
                  <Badge key={`${item}-${index}`} variant="secondary" className="gap-1">
                    {item}
                    <button type="button" onClick={() => removeAppliance(index)}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <Button type="button" variant="outline" onClick={onBack}>
                Back
              </Button>
              <Button type="submit">Continue</Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
