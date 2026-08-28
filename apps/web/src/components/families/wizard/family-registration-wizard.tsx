"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { WizardProgress } from "./wizard-progress";
import { StepHeadOfHousehold } from "./steps/step-head-of-household";
import { StepAddress } from "./steps/step-address";
import { StepFinancials } from "./steps/step-financials";
import { StepMembers } from "./steps/step-members";
import { StepEducation } from "./steps/step-education";
import { StepWelfare } from "./steps/step-welfare";
import { StepDocuments } from "./steps/step-documents";
import { StepSummary } from "./steps/step-summary";
import { EMPTY_WIZARD_STATE, type WizardState } from "./wizard-types";

export function FamilyRegistrationWizard() {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<WizardState>(EMPTY_WIZARD_STATE);

  function update(patch: Partial<WizardState>) {
    setState((prev) => ({ ...prev, ...patch }));
  }

  function next(patch: Partial<WizardState>) {
    update(patch);
    setStep((s) => Math.min(s + 1, 7));
  }

  function back() {
    setStep((s) => Math.max(s - 1, 0));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <WizardProgress currentStep={step} />
        </CardHeader>
      </Card>

      <div>
        {step === 0 && <StepHeadOfHousehold state={state} onNext={next} onUpdate={update} />}
        {step === 1 && <StepAddress state={state} onNext={next} onBack={back} />}
        {step === 2 && <StepFinancials state={state} onNext={next} onBack={back} />}
        {step === 3 && <StepMembers state={state} onNext={next} onBack={back} />}
        {step === 4 && <StepEducation state={state} onNext={next} onBack={back} />}
        {step === 5 && <StepWelfare state={state} onNext={next} onBack={back} />}
        {step === 6 && <StepDocuments state={state} onNext={next} onBack={back} />}
        {step === 7 && <StepSummary state={state} onBack={back} />}
      </div>
    </div>
  );
}
