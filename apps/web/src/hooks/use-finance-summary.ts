"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { FinanceSummary } from "@/lib/types";

export function useFinanceSummary(from: string, to: string) {
  return useQuery({
    queryKey: ["finance", "summary", from, to],
    queryFn: () => apiClient.get<FinanceSummary>("finance/summary", { from, to }),
  });
}
