"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Landmark } from "lucide-react";
import type { Mosque } from "@/lib/types";
import { setActiveMosqueId } from "@/lib/mosque-store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/**
 * SUPER_ADMIN has no home mosque, so every operational request needs an
 * explicit `mosqueId` (see `resolveMosqueId` on the API) or it 400s. This
 * lets them pick which mosque to act on; the choice is read by `apiClient`
 * (lib/mosque-store.ts) and stamped onto every request automatically.
 * Mosque resolution/auto-select itself lives in `useActiveMosque` — this
 * component is purely the picker UI.
 */
export function MosqueSwitcher({
  mosques,
  activeMosqueId,
}: {
  mosques: Mosque[];
  activeMosqueId: string | null;
}) {
  const queryClient = useQueryClient();

  function handleChange(id: string) {
    setActiveMosqueId(id);
    // Query keys don't encode mosqueId, so cached results from the previous
    // mosque must be force-refetched rather than just marked stale.
    queryClient.invalidateQueries({ refetchType: "all" });
  }

  if (mosques.length === 0) return null;

  return (
    <Select value={activeMosqueId ?? undefined} onValueChange={handleChange}>
      <SelectTrigger className="h-8 w-45 gap-1.5 text-xs">
        <Landmark className="h-3.5 w-3.5 shrink-0 opacity-70" />
        <SelectValue placeholder="Select mosque" />
      </SelectTrigger>
      <SelectContent>
        {mosques.map((mosque) => (
          <SelectItem key={mosque.id} value={mosque.id}>
            {mosque.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
