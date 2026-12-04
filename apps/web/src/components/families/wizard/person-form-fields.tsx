"use client";

import { GENDERS, MARITAL_STATUSES } from "@mcms/shared";
import type { PersonDraft } from "./wizard-types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Uncontrolled-by-parent editable person capture form, shared by the head
 * of household (step 1) and dynamic member rows (step 4) for a brand-new
 * person. Emits a full replacement draft on every field change. */
export function PersonFormFields({
  value,
  onChange,
  errors,
  role = "head",
}: {
  /** "member": NIC and contact number are optional (only name + gender required). */
  role?: "head" | "member";
  value: PersonDraft;
  onChange: (next: PersonDraft) => void;
  errors?: Partial<Record<keyof PersonDraft, string>>;
}) {
  function set<K extends keyof PersonDraft>(key: K, val: PersonDraft[K]) {
    onChange({ ...value, [key]: val });
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Label>Full name</Label>
        <Input className="mt-1" value={value.fullName} onChange={(e) => set("fullName", e.target.value)} />
        {errors?.fullName && <p className="mt-1 text-xs text-destructive">{errors.fullName}</p>}
      </div>

      <div>
        <Label>Area name (optional)</Label>
        <Input
          className="mt-1"
          placeholder="e.g. Gonawala, Saliyapura"
          value={value.areaName ?? ""}
          onChange={(e) => set("areaName", e.target.value)}
        />
      </div>

      <div>
        <Label>{role === "member" ? "NIC (optional)" : "NIC"}</Label>
        <Input
          className="mt-1"
          placeholder="199012345678 or 901234567V"
          value={value.nic}
          onChange={(e) => set("nic", e.target.value)}
        />
        {errors?.nic && <p className="mt-1 text-xs text-destructive">{errors.nic}</p>}
      </div>

      <div>
        <Label>Gender</Label>
        <Select value={value.gender} onValueChange={(v) => set("gender", v as PersonDraft["gender"])}>
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            {GENDERS.map((g) => (
              <SelectItem key={g} value={g}>
                {g}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>Date of birth (optional)</Label>
        <Input
          type="date"
          className="mt-1"
          value={value.dob}
          onChange={(e) => set("dob", e.target.value)}
        />
        {errors?.dob && <p className="mt-1 text-xs text-destructive">{errors.dob}</p>}
      </div>

      <div>
        <Label>Marital status</Label>
        <Select
          value={value.maritalStatus ?? ""}
          onValueChange={(v) => set("maritalStatus", v as PersonDraft["maritalStatus"])}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Select (optional)" />
          </SelectTrigger>
          <SelectContent>
            {MARITAL_STATUSES.map((m) => (
              <SelectItem key={m} value={m}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>{role === "member" ? "Contact number (optional)" : "Contact number"}</Label>
        <Input
          className="mt-1"
          placeholder="07XXXXXXXX"
          value={value.contactNumber}
          onChange={(e) => set("contactNumber", e.target.value)}
        />
        {errors?.contactNumber && <p className="mt-1 text-xs text-destructive">{errors.contactNumber}</p>}
      </div>

      <div>
        <Label>WhatsApp number (optional)</Label>
        <Input
          className="mt-1"
          value={value.whatsappNumber ?? ""}
          onChange={(e) => set("whatsappNumber", e.target.value)}
        />
      </div>

      <div>
        <Label>Monthly income (optional)</Label>
        <Input
          type="number"
          min={0}
          className="mt-1"
          value={value.monthlyIncome ?? ""}
          onChange={(e) => set("monthlyIncome", e.target.value ? Number(e.target.value) : undefined)}
        />
      </div>

      <div className="sm:col-span-2">
        <Label>Medical notes (optional, sensitive)</Label>
        <Textarea
          className="mt-1"
          rows={2}
          value={value.medicalNotes ?? ""}
          onChange={(e) => set("medicalNotes", e.target.value)}
        />
      </div>
    </div>
  );
}

export function emptyPersonDraft(): PersonDraft {
  return {
    fullName: "",
    nic: "",
    gender: "MALE",
    dob: "",
    contactNumber: "",
  };
}
