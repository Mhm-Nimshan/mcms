"use client";

import { useQuery } from "@tanstack/react-query";
import type { HomeOwnershipType, UtilityType } from "@mcms/shared";
import { apiClient } from "@/lib/api-client";
import type { FamilyUtilitiesReportRow, Paginated } from "@/lib/types";

export interface FamilyUtilitiesReportFilters {
  utilities?: UtilityType[];
  appliances?: string[];
  homeOwnership?: HomeOwnershipType;
  page?: number;
  pageSize?: number;
}

export function useFamilyUtilitiesReport(filters: FamilyUtilitiesReportFilters) {
  return useQuery({
    queryKey: ["family-utilities-report", filters],
    queryFn: () =>
      apiClient.get<Paginated<FamilyUtilitiesReportRow>>("families/report", {
        utilities: filters.utilities && filters.utilities.length > 0 ? filters.utilities.join(",") : undefined,
        appliances: filters.appliances && filters.appliances.length > 0 ? filters.appliances.join(",") : undefined,
        homeOwnership: filters.homeOwnership,
        page: filters.page,
        pageSize: filters.pageSize,
      }),
  });
}
