"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { CollectionPayment, Paginated } from "@/lib/types";

/**
 * Minimal read hook used by FamilyProfileView's Financial/Ledger tab.
 * The full Collections module's hooks (create payment, cancel, receipts,
 * collection types) live in a separate file — extend that one for new
 * collections-page functionality rather than duplicating this query here.
 */
export function useCollectionPaymentsByFamily(familyId: string | undefined) {
  return useQuery({
    queryKey: ["collection-payments", "family", familyId],
    queryFn: () => apiClient.get<Paginated<CollectionPayment>>("collections/payments", { familyId }),
    enabled: !!familyId,
  });
}
