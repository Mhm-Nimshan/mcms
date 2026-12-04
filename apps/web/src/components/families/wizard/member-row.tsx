"use client";

import { useState } from "react";
import { Search, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { RELATIONSHIP_TYPES, type RelationshipType } from "@mcms/shared";
import { ApiError } from "@/lib/api-client";
import { useSearchDuplicate } from "@/hooks/use-persons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { PersonFormFields, emptyPersonDraft } from "./person-form-fields";
import type { MemberDraft } from "./wizard-types";

export function MemberRow({
  member,
  onChange,
  onRemove,
}: {
  member: MemberDraft;
  onChange: (next: MemberDraft) => void;
  onRemove: () => void;
}) {
  const search = useSearchDuplicate();
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"EXISTING" | "NEW">(member.ref.mode);
  // Tracks whether we're still searching for an EXISTING person, as opposed
  // to having already attached one — decoupled from member.ref.mode so
  // "Change" can drop back to the search box without discarding EXISTING
  // mode itself (there's no "unattached" variant of PersonRefDraft).
  const [searching, setSearching] = useState(member.ref.mode !== "EXISTING");

  async function handleSearch() {
    if (!query.trim()) {
      toast.error("Enter an NIC or phone number");
      return;
    }
    const isPhoneLike = /^[0-9+]{7,}$/.test(query.trim());
    try {
      const result = await search.mutateAsync(
        isPhoneLike ? { phone: query.trim() } : { nic: query.trim() },
      );
      if (result) {
        onChange({
          ...member,
          ref: { mode: "EXISTING", personId: result.person.id, displayName: result.person.fullName },
        });
        setSearching(false);
        toast.success(`Attached ${result.person.fullName}`);
      } else {
        toast.error("No matching person found — switch to “New person” to register them");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Search failed");
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={mode === "EXISTING" ? "default" : "outline"}
              onClick={() => setMode("EXISTING")}
            >
              Existing person
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "NEW" ? "default" : "outline"}
              onClick={() => {
                setMode("NEW");
                if (member.ref.mode !== "NEW") {
                  onChange({ ...member, ref: { mode: "NEW", person: emptyPersonDraft() } });
                }
              }}
            >
              New person
            </Button>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onRemove}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>

        {mode === "EXISTING" && (
          <>
            {!searching && member.ref.mode === "EXISTING" && (
              <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 p-3 text-sm">
                <UserCheck className="h-4 w-4 text-success" />
                {member.ref.displayName}
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="ml-auto h-auto p-0"
                  onClick={() => setSearching(true)}
                >
                  Change
                </Button>
              </div>
            )}
            {(searching || member.ref.mode !== "EXISTING") && (
              <div className="flex gap-2">
                <Input
                  placeholder="NIC or phone number"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Button type="button" onClick={handleSearch} disabled={search.isPending}>
                  <Search className="h-4 w-4" />
                  Search
                </Button>
              </div>
            )}
          </>
        )}
        {mode === "NEW" && member.ref.mode === "NEW" && (
          <PersonFormFields
            value={member.ref.person}
            role="member"
            onChange={(person) => onChange({ ...member, ref: { mode: "NEW", person } })}
          />
        )}

        <div className="max-w-xs">
          <Label>Relationship to head</Label>
          <Select
            value={member.relationship}
            onValueChange={(v) => onChange({ ...member, relationship: v as RelationshipType })}
          >
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RELATIONSHIP_TYPES.filter((r) => r !== "HEAD").map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}
