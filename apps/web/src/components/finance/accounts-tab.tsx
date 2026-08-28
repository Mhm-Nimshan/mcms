"use client";

import { useState } from "react";
import type { Role } from "@mcms/shared";
import { useCurrentUser } from "@/hooks/use-auth";
import { useAccounts } from "@/hooks/use-finance";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NewAccountDialog } from "./new-account-dialog";

const FINANCE_ROLES: Role[] = ["SUPER_ADMIN", "MOSQUE_ADMIN", "FINANCE_OFFICER"];

export function AccountsTab() {
  const { data: user } = useCurrentUser();
  const canManage = !!user && FINANCE_ROLES.includes(user.role);
  const [open, setOpen] = useState(false);
  const { data: accounts, isLoading } = useAccounts();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        {canManage && <Button onClick={() => setOpen(true)}>Add account</Button>}
      </div>

      <Card>
        <CardContent className="p-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Internal</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!isLoading && accounts?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    No accounts set up yet.
                  </TableCell>
                </TableRow>
              )}
              {accounts?.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.name}</TableCell>
                  <TableCell>{a.code}</TableCell>
                  <TableCell>{a.type}</TableCell>
                  <TableCell>{a.isInternal ? <Badge variant="secondary">Internal</Badge> : "—"}</TableCell>
                  <TableCell>
                    <Badge variant={a.isActive ? "success" : "secondary"}>
                      {a.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {canManage && <NewAccountDialog open={open} onOpenChange={setOpen} />}
    </div>
  );
}
