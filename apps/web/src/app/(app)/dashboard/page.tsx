"use client";

import Link from "next/link";
import { Users, HeartHandshake, TrendingUp, TrendingDown, PlusCircle } from "lucide-react";
import { useFamilies } from "@/hooks/use-families";
import { useWelfareRecords } from "@/hooks/use-welfare";
import { useFinanceSummary } from "@/hooks/use-finance-summary";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function monthRange() {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

export default function DashboardPage() {
  const { from, to } = monthRange();
  const families = useFamilies({ page: 1, pageSize: 1 });
  const welfare = useWelfareRecords();
  const summary = useFinanceSummary(from, to);

  const activeWelfareCount = welfare.data?.filter((w) => w.isActive).length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of your mosque community</p>
        </div>
        <Button asChild>
          <Link href="/families/register">
            <PlusCircle className="h-4 w-4" />
            Register a family
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Registered families"
          icon={Users}
          value={families.isLoading ? undefined : String(families.data?.total ?? 0)}
        />
        <StatCard
          title="Active welfare cases"
          icon={HeartHandshake}
          value={welfare.isLoading ? undefined : String(activeWelfareCount)}
        />
        <StatCard
          title="Income this month"
          icon={TrendingUp}
          value={summary.isLoading ? undefined : formatCurrency(summary.data?.totalIncome ?? 0)}
          tone="success"
        />
        <StatCard
          title="Expense this month"
          icon={TrendingDown}
          value={summary.isLoading ? undefined : formatCurrency(summary.data?.totalExpense ?? 0)}
          tone="destructive"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick links</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/families">Browse families</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/collections">Record a collection</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/finance">Cash book &amp; ledger</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">This month's net surplus</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.isLoading ? (
              <Skeleton className="h-9 w-40" />
            ) : (
              <p
                className={
                  (summary.data?.netSurplus ?? 0) >= 0
                    ? "text-3xl font-semibold text-success"
                    : "text-3xl font-semibold text-destructive"
                }
              >
                {formatCurrency(summary.data?.netSurplus ?? 0)}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Income minus expenses, excluding internal cash/bank transfers.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string | undefined;
  icon: typeof Users;
  tone?: "success" | "destructive";
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
          {value === undefined ? (
            <Skeleton className="mt-2 h-7 w-20" />
          ) : (
            <p
              className={
                "mt-1 text-2xl font-semibold " +
                (tone === "success" ? "text-success" : tone === "destructive" ? "text-destructive" : "")
              }
            >
              {value}
            </p>
          )}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
