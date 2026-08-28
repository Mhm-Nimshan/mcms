"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Mosque } from "@/lib/types";

/** SUPER_ADMIN only — `GET /mosques` 403s for every other role. */
export function useMosques(enabled: boolean) {
  return useQuery({
    queryKey: ["mosques"],
    queryFn: () => apiClient.get<Mosque[]>("mosques"),
    enabled,
    staleTime: 5 * 60_000,
  });
}
