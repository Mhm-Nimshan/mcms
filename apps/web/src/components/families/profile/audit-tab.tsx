import { useAuditLogs } from "@/hooks/use-audit-logs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export function AuditTab({ familyId }: { familyId: string }) {
  const { data, isLoading, error } = useAuditLogs({ entityType: "Family", entityId: familyId });

  if (isLoading) return <Skeleton className="h-32 w-full" />;

  if (error) {
    return (
      <p className="text-sm text-muted-foreground">
        You don&apos;t have permission to view the audit trail for this family.
      </p>
    );
  }

  if (!data || data.items.length === 0) {
    return <p className="text-sm text-muted-foreground">No audit events recorded for this family.</p>;
  }

  return (
    <div className="space-y-2">
      {data.items.map((entry) => (
        <div key={entry.id} className="flex items-center justify-between rounded-md border border-border p-3 text-sm">
          <div>
            <Badge variant="outline">{entry.action.replace(/_/g, " ")}</Badge>
            <span className="ml-2 text-muted-foreground">by {entry.actor?.fullName ?? "system"}</span>
          </div>
          <span className="text-xs text-muted-foreground">{new Date(entry.createdAt).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}
