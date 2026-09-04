"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSubmitFamilyRegistration } from "@/hooks/use-families";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { ApiError } from "@/lib/api-client";
import { buildRegistrationPayload } from "../build-payload";
import { memberLabel, type WizardState } from "../wizard-types";

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

export function StepSummary({
  state,
  onBack,
}: {
  state: WizardState;
  onBack: () => void;
}) {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(false);
  const submit = useSubmitFamilyRegistration();

  const headName =
    state.headOfHousehold?.mode === "EXISTING"
      ? state.headOfHousehold.displayName
      : state.headOfHousehold?.person.fullName ?? "—";

  async function handleSubmit() {
    if (!confirmed) {
      toast.error("Please confirm the details before submitting");
      return;
    }
    try {
      const payload = buildRegistrationPayload(state);
      const family = await submit.mutateAsync(payload);
      toast.success(`Family ${family.registrationCode} registered`);
      router.push(`/families/${family.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to submit registration");
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Head of household</CardTitle>
        </CardHeader>
        <CardContent>
          <SummaryRow label="Name" value={headName} />
          {state.separationReason && (
            <SummaryRow label="Reason for new household" value={state.separationReason.replace(/_/g, " ")} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Address</CardTitle>
        </CardHeader>
        <CardContent>
          <SummaryRow label="GN Division" value={state.address?.gnDivisionName ?? "—"} />
          <SummaryRow label="DS Division" value={state.address?.dsDivision ?? "—"} />
          <SummaryRow label="District" value={state.address?.district ?? "—"} />
          <SummaryRow label="House address" value={state.address?.houseAddress ?? "—"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Financials &amp; housing</CardTitle>
        </CardHeader>
        <CardContent>
          <SummaryRow label="Monthly income" value={String(state.financials?.monthlyIncome ?? 0)} />
          <SummaryRow label="Monthly expenditure" value={String(state.financials?.monthlyExpenditure ?? 0)} />
          <SummaryRow label="Home ownership" value={state.financials?.homeOwnership ?? "—"} />
          <SummaryRow label="Utilities" value={state.financials?.utilities.join(", ") || "None"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Family members ({state.members.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {state.members.length === 0 && <p className="text-sm text-muted-foreground">No additional members.</p>}
          {state.members.map((m) => (
            <SummaryRow
              key={m.localId}
              label={m.relationship}
              value={m.ref.mode === "EXISTING" ? m.ref.displayName : m.ref.person.fullName}
            />
          ))}
        </CardContent>
      </Card>

      {(state.educationRequirements.length > 0 || state.welfareRecords.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Education &amp; welfare</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {state.educationRequirements.map((e, i) => (
              <SummaryRow
                key={`edu-${i}`}
                label={`${memberLabel(state, e.memberLocalId)} — ${e.category.replace(/_/g, " ")}`}
                value={e.requestedAmount ? String(e.requestedAmount) : ""}
              />
            ))}
            {state.welfareRecords.map((w, i) => (
              <SummaryRow
                key={`welfare-${i}`}
                label={`${memberLabel(state, w.memberLocalId)} — ${w.category.replace(/_/g, " ")}`}
                value={w.severity ?? ""}
              />
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4">
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} />
            I have reviewed the details above and confirm they are accurate.
          </label>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" onClick={handleSubmit} disabled={submit.isPending}>
          {submit.isPending ? "Submitting…" : "Submit registration"}
        </Button>
      </div>
    </div>
  );
}
