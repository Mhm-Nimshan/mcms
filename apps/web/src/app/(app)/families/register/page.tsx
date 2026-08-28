import { FamilyRegistrationWizard } from "@/components/families/wizard/family-registration-wizard";

export default function RegisterFamilyPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Register a family</h1>
        <p className="text-sm text-muted-foreground">
          Complete all 8 steps to register a new household.
        </p>
      </div>
      <FamilyRegistrationWizard />
    </div>
  );
}
