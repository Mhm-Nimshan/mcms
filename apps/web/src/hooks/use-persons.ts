"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { DuplicateSearchResult, PersonResponse } from "@/lib/types";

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

/** Optional fields use null to clear a stored value. */
export interface UpdatePersonInput {
  fullName?: string;
  gender?: string;
  nic?: string | null;
  dob?: string | null;
  maritalStatus?: string | null;
  areaName?: string | null;
  contactNumber?: string | null;
  whatsappNumber?: string | null;
  monthlyIncome?: number | null;
  medicalNotes?: string | null;
}

export function useUpdatePerson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: UpdatePersonInput & { id: string }) =>
      apiClient.patch<PersonResponse>(`persons/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["families"] });
    },
  });
}
