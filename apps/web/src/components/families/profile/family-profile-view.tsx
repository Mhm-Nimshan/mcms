"use client";

import { useFamilyProfile } from "@/hooks/use-families";
import { useCurrentUser } from "@/hooks/use-auth";
import { FAMILY_EDIT_ROLES, hasRole } from "@/lib/permissions";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OverviewTab } from "./overview-tab";
import { FamilyTreeTab } from "./family-tree-tab";
import { LedgerTab } from "./ledger-tab";
import { DuesTab } from "./dues-tab";
import { WelfareTab } from "./welfare-tab";
import { AuditTab } from "./audit-tab";
import { QrCodeDialog } from "./qr-code-dialog";
import { EditFamilyDialog } from "./edit-family-dialog";

export function FamilyProfileView({ familyId }: { familyId: string }) {
  const { data: family, isLoading, error } = useFamilyProfile(familyId);
  const { data: user } = useCurrentUser();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error || !family) {
    return <p className="text-sm text-destructive">Family not found.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{family.registrationCode}</h1>
        <Badge variant={family.isActive ? "success" : "secondary"}>
          {family.isActive ? "Active" : "Inactive"}
        </Badge>
        <span className="text-sm text-muted-foreground">
          Registered {new Date(family.createdAt).toLocaleDateString()}
        </span>
        <div className="ml-auto flex items-center gap-2">
          {hasRole(user?.role, FAMILY_EDIT_ROLES) && <EditFamilyDialog family={family} />}
          <QrCodeDialog familyId={family.id} registrationCode={family.registrationCode} />
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tree">Family Tree</TabsTrigger>
          <TabsTrigger value="ledger">Financial / Ledger</TabsTrigger>
          <TabsTrigger value="dues">Dues</TabsTrigger>
          <TabsTrigger value="welfare">Welfare</TabsTrigger>
          <TabsTrigger value="audit">Audit History</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <OverviewTab family={family} />
        </TabsContent>
        <TabsContent value="tree">
          <FamilyTreeTab family={family} />
        </TabsContent>
        <TabsContent value="ledger">
          <LedgerTab familyId={family.id} />
        </TabsContent>
        <TabsContent value="dues">
          <DuesTab familyId={family.id} />
        </TabsContent>
        <TabsContent value="welfare">
          <WelfareTab family={family} />
        </TabsContent>
        <TabsContent value="audit">
          <AuditTab familyId={family.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
