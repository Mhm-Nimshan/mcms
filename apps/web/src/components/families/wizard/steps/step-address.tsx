"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { familyAddressSchema, type FamilyAddressInput } from "@mcms/shared";
import { useGnDivisions } from "@/hooks/use-gn-divisions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Skeleton } from "@/components/ui/skeleton";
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
  const { data: gnDivisions, isLoading } = useGnDivisions();
  const form = useForm<FamilyAddressInput>({
    resolver: zodResolver(familyAddressSchema),
    defaultValues: state.address ?? {
      gnDivisionId: "",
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
              name="gnDivisionId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>GN Division</FormLabel>
                  {isLoading ? (
                    <Skeleton className="h-9 w-full" />
                  ) : (
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        field.onChange(v);
                        const division = gnDivisions?.find((g) => g.id === v);
                        if (division) {
                          form.setValue("dsDivision", division.dsDivision);
                          form.setValue("district", division.district);
                        }
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select GN Division" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {gnDivisions?.map((division) => (
                          <SelectItem key={division.id} value={division.id}>
                            {division.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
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
