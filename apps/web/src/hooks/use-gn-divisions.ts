"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { GnDivision } from "@/lib/types";

export function useGnDivisions() {
  return useQuery({
    queryKey: ["gn-divisions"],
    queryFn: () => apiClient.get<GnDivision[]>("gn-divisions"),
    staleTime: 5 * 60_000,
  });
}
