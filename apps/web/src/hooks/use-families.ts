"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FamilyRegistrationInput, RelationshipType, SeparationReason } from "@mcms/shared";
import { apiClient } from "@/lib/api-client";
import type { FamilyProfile, FamilySummary, Paginated } from "@/lib/types";

export function useFamilies(params: { search?: string; page?: number; pageSize?: number }) {
  return useQuery({
    queryKey: ["families", params],
    queryFn: () =>
      apiClient.get<Paginated<FamilySummary>>("families", {
        search: params.search,
        page: params.page,
        pageSize: params.pageSize,
      }),
  });
}

export function useFamilyProfile(id: string | undefined) {
  return useQuery({
    queryKey: ["families", id],
    queryFn: () => apiClient.get<FamilyProfile>(`families/${id}`),
    enabled: !!id,
  });
}

export function familyQrCodeUrl(id: string): string {
  return apiClient.downloadUrl(`families/${id}/qr`);
}

export function useSubmitFamilyRegistration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: FamilyRegistrationInput) =>
      apiClient.post<FamilyProfile>("families/register", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["families"] });
    },
  });
}

export function useTransferToNewHousehold() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { personId: string; separationReason: SeparationReason; separationNotes?: string }) =>
      apiClient.post(`families/transfer/${input.personId}`, {
        separationReason: input.separationReason,
        separationNotes: input.separationNotes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["families"] });
    },
  });
}

export function useLinkToExistingFamily() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { familyId: string; personId: string; relationship: RelationshipType }) =>
      apiClient.post(`families/${input.familyId}/members`, {
        personId: input.personId,
        relationship: input.relationship,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["families"] });
    },
  });
}

export interface UpdateFamilyInput {
  notes?: string;
  isActive?: boolean;
  address?: { gnDivisionName: string; dsDivision: string; district: string; houseAddress: string };
  financials?: {
    monthlyIncome: number;
    monthlyExpenditure: number;
    homeOwnership: string;
    utilities: string[];
    appliances: string[];
  };
}

export function useUpdateFamily(familyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateFamilyInput) => apiClient.patch<FamilyProfile>(`families/${familyId}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["families"] });
      queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}
