"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { familyAddressSchema, type FamilyAddressInput } from "@mcms/shared";
import { useGnDivisions } from "@/hooks/use-gn-divisions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export function StepAddress({
  state,
  onNext,
  onBack,
}: {
  state: WizardState;
  onNext: (patch: Partial<WizardState>) => void;
  onBack: () => void;
}) {
  const { data: gnDivisions } = useGnDivisions();
  const form = useForm<FamilyAddressInput>({
    resolver: zodResolver(familyAddressSchema),
    defaultValues: state.address ?? {
      gnDivisionName: "",
      dsDivision: "",
      district: "",
      houseAddress: "",
    },
  });

  function onSubmit(values: FamilyAddressInput) {
    onNext({ address: values });
  }

  return (
    <Card>
      <CardContent className="p-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="gnDivisionName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>GN Division</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Gonawala North" list="gn-division-suggestions" {...field} />
                  </FormControl>
                  <datalist id="gn-division-suggestions">
                    {gnDivisions?.map((division) => (
                      <option key={division.id} value={division.name} />
                    ))}
                  </datalist>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="dsDivision"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>DS Division</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="district"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>District</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="houseAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>House address</FormLabel>
                  <FormControl>
                    <Input placeholder="House number, street" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
