"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { WelfareRecordView } from "@/lib/types";

export function useWelfareRecords(familyId?: string) {
  return useQuery({
    queryKey: ["welfare-records", familyId ?? "all"],
    queryFn: () =>
      apiClient.get<WelfareRecordView[]>("welfare-records", familyId ? { familyId } : undefined),
  });
}
