"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Role } from "@mcms/shared";
import { useMosques } from "./use-mosques";
import { getActiveMosqueId, setActiveMosqueId, subscribeActiveMosqueId } from "@/lib/mosque-store";

/**
 * SUPER_ADMIN has no home mosque, so every operational request needs an
 * explicit mosqueId (see resolveMosqueId on the API) or it 400s. Mosque-scoped
 * roles resolve instantly since the API ignores this for them. Pages must
 * wait for `isResolving` to clear before firing any data queries — otherwise
 * the first paint's requests fire before the auto-select below runs and 400.
 */
export function useActiveMosque(role: Role | undefined) {
  const isSuperAdmin = role === "SUPER_ADMIN";
  const { data: mosques, isLoading: isLoadingMosques } = useMosques(isSuperAdmin);
  const activeMosqueId = useSyncExternalStore(
    subscribeActiveMosqueId,
    getActiveMosqueId,
    () => null,
  );

  useEffect(() => {
    if (isSuperAdmin && !activeMosqueId && mosques && mosques.length > 0) {
      setActiveMosqueId(mosques[0].id);
    }
  }, [isSuperAdmin, activeMosqueId, mosques]);

  return {
    mosques: mosques ?? [],
    activeMosqueId,
    isLoadingMosques,
    isResolving: isSuperAdmin && !activeMosqueId,
  };
}
