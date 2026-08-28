import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { WIZARD_STEPS } from "./wizard-types";

export function WizardProgress({ currentStep }: { currentStep: number }) {
  const percent = Math.round(((currentStep + 1) / WIZARD_STEPS.length) * 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">
          Step {currentStep + 1} of {WIZARD_STEPS.length}: {WIZARD_STEPS[currentStep]}
        </span>
        <span className="text-muted-foreground">{percent}%</span>
      </div>
      <Progress value={percent} />
      <div className="hidden flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground md:flex">
        {WIZARD_STEPS.map((label, i) => (
          <span
            key={label}
            className={cn(
              "flex items-center gap-1",
              i === currentStep && "font-medium text-foreground",
              i < currentStep && "text-success",
            )}
          >
            {i < currentStep ? <Check className="h-3 w-3" /> : <span>{i + 1}.</span>}
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
