import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { FamilyProfile } from "@/lib/types";

function severityVariant(severity: string | null) {
  if (severity === "CRITICAL" || severity === "HIGH") return "destructive" as const;
  if (severity === "MEDIUM") return "warning" as const;
  return "secondary" as const;
}

export function WelfareTab({ family }: { family: FamilyProfile }) {
  if (family.welfareRecords.length === 0) {
    return <p className="text-sm text-muted-foreground">No welfare records for this family.</p>;
  }

  return (
    <div className="space-y-3">
      {family.welfareRecords.map((record) => {
        const person = family.members.find((m) => m.person.id === record.personId)?.person;
        return (
          <Card key={record.id}>
            <CardContent className="space-y-1 p-4 text-sm">
              <div className="flex items-center gap-2">
                <p className="font-medium">{person?.fullName ?? "Member"}</p>
                <Badge variant="outline">{record.category.replace(/_/g, " ")}</Badge>
                {record.severity && (
                  <Badge variant={severityVariant(record.severity)}>{record.severity}</Badge>
                )}
                {!record.isActive && <Badge variant="secondary">Inactive</Badge>}
              </div>
              {record.notes && <p className="text-muted-foreground">{record.notes}</p>}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
