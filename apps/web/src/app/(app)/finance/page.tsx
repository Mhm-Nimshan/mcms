"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CashBookTab } from "@/components/finance/cash-book-tab";
import { TransactionsTab } from "@/components/finance/transactions-tab";
import { DailyClosingTab } from "@/components/finance/daily-closing-tab";
import { AccountsTab } from "@/components/finance/accounts-tab";

export default function FinancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Finance</h1>
        <p className="text-sm text-muted-foreground">
          Chart of accounts, cash book, ledger transactions, and daily cash closing.
        </p>
      </div>

      <Tabs defaultValue="cash-book">
        <TabsList>
          <TabsTrigger value="cash-book">Cash Book</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="daily-closing">Daily Closing</TabsTrigger>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
        </TabsList>
        <TabsContent value="cash-book">
          <CashBookTab />
        </TabsContent>
        <TabsContent value="transactions">
          <TransactionsTab />
        </TabsContent>
        <TabsContent value="daily-closing">
          <DailyClosingTab />
        </TabsContent>
        <TabsContent value="accounts">
          <AccountsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
