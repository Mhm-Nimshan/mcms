"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MonthlyDuesReport } from "@/components/reports/monthly-dues-report";
import { FamilyUtilitiesReport } from "@/components/reports/family-utilities-report";

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="text-sm text-muted-foreground">Monthly dues collection and family details filtering.</p>
      </div>

      <Tabs defaultValue="dues">
        <TabsList>
          <TabsTrigger value="dues">Monthly Dues</TabsTrigger>
          <TabsTrigger value="utilities">Family Utilities</TabsTrigger>
        </TabsList>
        <TabsContent value="dues">
          <MonthlyDuesReport />
        </TabsContent>
        <TabsContent value="utilities">
          <FamilyUtilitiesReport />
        </TabsContent>
      </Tabs>
    </div>
  );
}
