"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CollectionPaymentInput, CollectionTypeInput, PaymentStatus } from "@mcms/shared";
import { apiClient } from "@/lib/api-client";
import type { CollectionPayment, CollectionType, Paginated } from "@/lib/types";

/**
 * Full Collections module hooks — collection types CRUD, paginated payment
 * listing/filtering, recording payments, and cancelling them. The read-only
 * `useCollectionPaymentsByFamily` used by the family profile's ledger tab
 * lives in `use-collection-payments.ts` — don't duplicate it here.
 */

export function useCollectionTypes() {
  return useQuery({
    queryKey: ["collection-types"],
    queryFn: () => apiClient.get<CollectionType[]>("collections/types"),
    staleTime: 5 * 60_000,
  });
}

export function useCreateCollectionType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CollectionTypeInput) =>
      apiClient.post<CollectionType>("collections/types", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collection-types"] });
    },
  });
}

export interface CollectionPaymentFilters {
  familyId?: string;
  personId?: string;
  status?: PaymentStatus;
  page?: number;
  pageSize?: number;
}

export function useCollectionPayments(filters: CollectionPaymentFilters) {
  return useQuery({
    queryKey: ["collection-payments", filters],
    queryFn: () =>
      apiClient.get<Paginated<CollectionPayment>>("collections/payments", {
        familyId: filters.familyId,
        personId: filters.personId,
        status: filters.status,
        page: filters.page,
        pageSize: filters.pageSize,
      }),
  });
}

export function useCreateCollectionPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CollectionPaymentInput) =>
      apiClient.post<CollectionPayment>("collections/payments", input),
    onSuccess: () => {
      // Matches every cached list under the "collection-payments" key —
      // the collections page's own filters AND the family ledger tab's
      // ["collection-payments", "family", familyId] query.
      queryClient.invalidateQueries({ queryKey: ["collection-payments"] });
      queryClient.invalidateQueries({ queryKey: ["collection-types"] });
    },
  });
}

export function useCancelCollectionPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; reason: string }) =>
      apiClient.post<CollectionPayment>(`collections/payments/${input.id}/cancel`, {
        reason: input.reason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collection-payments"] });
    },
  });
}

export interface UpdateCollectionPaymentInput {
  id: string;
  collectionTypeId?: string;
  amount?: number;
  paymentMethod?: string;
  paidAt?: string;
  notes?: string;
}

export function useUpdateCollectionPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateCollectionPaymentInput) =>
      apiClient.patch<CollectionPayment>(`collections/payments/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collection-payments"] });
      queryClient.invalidateQueries({ queryKey: ["cash-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["cash-book"] });
      queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}
