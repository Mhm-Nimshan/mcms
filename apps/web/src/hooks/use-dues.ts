"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DuesPledgeInput } from "@mcms/shared";
import { apiClient } from "@/lib/api-client";
import type { DuesLedgerRow, DuesPledge } from "@/lib/types";

export function useFamilyDuesPledges(familyId: string | undefined) {
  return useQuery({
    queryKey: ["dues-pledges", familyId],
    queryFn: () => apiClient.get<DuesPledge[]>("collections/dues/pledges", { familyId }),
    enabled: !!familyId,
  });
}

export function useUpsertDuesPledge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DuesPledgeInput) => apiClient.post<DuesPledge>("collections/dues/pledges", input),
    onSuccess: (_pledge, variables) => {
      queryClient.invalidateQueries({ queryKey: ["dues-pledges", variables.familyId] });
      queryClient.invalidateQueries({ queryKey: ["dues-ledger"] });
    },
  });
}

export function useDuesLedger(params: { collectionTypeId: string | undefined; year: number; familyId?: string }) {
  return useQuery({
    queryKey: ["dues-ledger", params],
    queryFn: () =>
      apiClient.get<DuesLedgerRow[]>("collections/dues/ledger", {
        collectionTypeId: params.collectionTypeId,
        year: params.year,
        familyId: params.familyId,
      }),
    enabled: !!params.collectionTypeId,
  });
}
