import { Crown, User } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/hooks/use-auth";
import { FAMILY_EDIT_ROLES, hasRole } from "@/lib/permissions";
import type { FamilyProfile } from "@/lib/types";
import { EditPersonDialog } from "./edit-person-dialog";

export function FamilyTreeTab({ family }: { family: FamilyProfile }) {
  const { data: user } = useCurrentUser();
  const canEdit = hasRole(user?.role, FAMILY_EDIT_ROLES);
  return (
    <div className="space-y-3">
      {family.members.map((member) => (
        <Card key={member.id}>
          <CardContent className="flex flex-wrap items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
              {member.isHead ? <Crown className="h-5 w-5" /> : <User className="h-5 w-5" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-medium">{member.person.fullName}</p>
                <Badge variant="outline">{member.relationship}</Badge>
                {!member.isCurrent && <Badge variant="secondary">Former member</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">
                {member.person.nic ? `NIC ${member.person.nic} · ` : ""}{member.person.gender}
                {member.person.dob ? ` · ${new Date(member.person.dob).toLocaleDateString()}` : ""}
                {member.person.areaName ? ` · ${member.person.areaName}` : ""}
              </p>
            </div>
            <div className="text-sm text-muted-foreground">
              {member.person.contactNumber && <p>Contact: {member.person.contactNumber}</p>}
              <p>Joined: {new Date(member.dateJoined).toLocaleDateString()}</p>
            </div>
            {canEdit && <EditPersonDialog person={member.person} isHead={member.isHead} />}
          </CardContent>
        </Card>
      ))}
      {family.members.length === 0 && (
        <p className="text-sm text-muted-foreground">No members recorded.</p>
      )}
    </div>
  );
}
