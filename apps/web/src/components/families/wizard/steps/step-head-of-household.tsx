"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, UserCheck } from "lucide-react";
import { toast } from "sonner";
import type { SeparationReason } from "@mcms/shared";
import { ApiError } from "@/lib/api-client";
import { useSearchDuplicate } from "@/hooks/use-persons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { ExistingPersonModal } from "../existing-person-modal";
import { PersonFormFields, emptyPersonDraft } from "../person-form-fields";
import { validatePersonDraft } from "../wizard-validation";
import type { PersonDraft, PersonRefDraft, WizardState } from "../wizard-types";

export function StepHeadOfHousehold({
  state,
  onNext,
  onUpdate,
}: {
  state: WizardState;
  onNext: (patch: Partial<WizardState>) => void;
  onUpdate: (patch: Partial<WizardState>) => void;
}) {
  const router = useRouter();
  const search = useSearchDuplicate();
  const [nic, setNic] = useState("");
  const [phone, setPhone] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [showNewPersonForm, setShowNewPersonForm] = useState(state.headOfHousehold?.mode === "NEW");
  const [draft, setDraft] = useState<PersonDraft>(
    state.headOfHousehold?.mode === "NEW" ? state.headOfHousehold.person : emptyPersonDraft(),
  );
  const [errors, setErrors] = useState<ReturnType<typeof validatePersonDraft>>({});

  async function handleSearch() {
    if (!nic.trim() && !phone.trim()) {
      toast.error("Enter an NIC or phone number to search");
      return;
    }
    try {
      const result = await search.mutateAsync({ nic: nic || undefined, phone: phone || undefined });
      if (result) {
        setModalOpen(true);
      } else {
        setShowNewPersonForm(true);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Search failed");
    }
  }

  function handleContinueWithNew() {
    const validationErrors = validatePersonDraft(draft);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    const ref: PersonRefDraft = { mode: "NEW", person: draft };
    onNext({ headOfHousehold: ref, separationReason: undefined, separationNotes: undefined });
  }

  function handleCreateNewHousehold(reason: SeparationReason, notes?: string) {
    if (!search.data?.person) return;
    setModalOpen(false);
    const ref: PersonRefDraft = {
      mode: "EXISTING",
      personId: search.data.person.id,
      displayName: search.data.person.fullName,
    };
    onNext({ headOfHousehold: ref, separationReason: reason, separationNotes: notes });
  }

  function handleViewPerson() {
    setModalOpen(false);
    if (search.data?.currentFamily) {
      router.push(`/families/${search.data.currentFamily.id}`);
    } else if (search.data?.person) {
      toast.info(`${search.data.person.fullName} · NIC ${search.data.person.nic} — not linked to a family yet.`);
    }
  }

  function handleLinkToExistingFamily() {
    setModalOpen(false);
    if (search.data?.currentFamily) {
      toast.info("Redirecting to the existing family — this registration isn't needed.");
      router.push(`/families/${search.data.currentFamily.id}`);
    }
  }

  if (state.headOfHousehold && !showNewPersonForm) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <UserCheck className="h-5 w-5 text-success" />
            <div>
              <p className="font-medium">
                {state.headOfHousehold.mode === "EXISTING"
                  ? state.headOfHousehold.displayName
                  : state.headOfHousehold.person.fullName}
              </p>
              <p className="text-sm text-muted-foreground">
                {state.headOfHousehold.mode === "EXISTING"
                  ? "Existing person — new household will be created for them."
                  : "New person"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Button
          variant="outline"
          onClick={() => {
            setShowNewPersonForm(false);
            onUpdate({ headOfHousehold: null, separationReason: undefined, separationNotes: undefined });
          }}
        >
          Change head of household
        </Button>
        <div className="flex justify-end">
          <Button onClick={() => onNext({})}>Continue</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-3 p-4">
          <p className="text-sm font-medium">Search for the head of household</p>
          <p className="text-xs text-muted-foreground">
            Search by NIC or phone number to check whether this person is already registered.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>NIC</Label>
              <Input className="mt-1" value={nic} onChange={(e) => setNic(e.target.value)} />
            </div>
            <div>
              <Label>Phone number</Label>
              <Input className="mt-1" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <Button onClick={handleSearch} disabled={search.isPending}>
            <Search className="h-4 w-4" />
            {search.isPending ? "Searching…" : "Search"}
          </Button>
        </CardContent>
      </Card>

      {showNewPersonForm && (
        <Card>
          <CardContent className="space-y-4 p-4">
            <p className="text-sm font-medium">No match found — register a new person</p>
            <PersonFormFields value={draft} onChange={setDraft} errors={errors} />
            <div className="flex justify-end">
              <Button onClick={handleContinueWithNew}>Continue</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {search.data && (
        <ExistingPersonModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          result={search.data}
          onViewPerson={handleViewPerson}
          onLinkToExistingFamily={handleLinkToExistingFamily}
          onCreateNewHousehold={handleCreateNewHousehold}
        />
      )}
    </div>
  );
}
