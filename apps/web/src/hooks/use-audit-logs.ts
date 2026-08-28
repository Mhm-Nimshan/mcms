"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { AuditLogEntry, Paginated } from "@/lib/types";

export function useAuditLogs(filters: { entityType?: string; entityId?: string; page?: number }) {
  return useQuery({
    queryKey: ["audit-logs", filters],
    queryFn: () => apiClient.get<Paginated<AuditLogEntry>>("audit-logs", filters),
    enabled: !!filters.entityId,
  });
}
