"use client";

import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { DuplicateSearchResult } from "@/lib/types";

export interface SearchDuplicateInput {
  nic?: string;
  phone?: string;
}

export function useSearchDuplicate() {
  return useMutation({
    mutationFn: (input: SearchDuplicateInput) =>
      apiClient.get<DuplicateSearchResult | null>(
        "persons/search-duplicate",
        input as Record<string, string>,
      ),
  });
}
