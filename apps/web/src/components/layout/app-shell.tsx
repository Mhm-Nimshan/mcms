"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu } from "lucide-react";
import { useCurrentUser, useLogout } from "@/hooks/use-auth";
import { useActiveMosque } from "@/hooks/use-active-mosque";
import { NAV_ITEMS } from "./nav-items";
import { MosqueSwitcher } from "./mosque-switcher";
import { setActiveMosqueId } from "@/lib/mosque-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

function mosqueGateMessage(isLoadingMosques: boolean, mosqueCount: number): string {
  if (isLoadingMosques) return "Loading mosques…";
  if (mosqueCount === 0) return "No mosques configured yet — ask a SUPER_ADMIN to create one.";
  return "Selecting a mosque…";
}

function roleLabel(role: string) {
  return role
    .split("_")
    .map((w) => w[0] + w.slice(1).toLowerCase())
    .join(" ");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, isLoading } = useCurrentUser();
  const logout = useLogout();
  const { mosques, activeMosqueId, isResolving, isLoadingMosques } = useActiveMosque(user?.role);

  async function handleLogout() {
    await logout.mutateAsync();
    setActiveMosqueId(null);
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-semibold">
            M
          </div>
          <span className="font-semibold">MCMS</span>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role))).map(
            (item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            },
          )}
        </nav>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4">
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden md:block" />
          <div className="flex items-center gap-3">
            {!isLoading && user?.role === "SUPER_ADMIN" && (
              <MosqueSwitcher mosques={mosques} activeMosqueId={activeMosqueId} />
            )}
            {!isLoading && user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                      {user.fullName.slice(0, 1).toUpperCase()}
                    </div>
                    <span className="hidden text-sm sm:inline">{user.fullName}</span>
                    <Badge variant="secondary" className="hidden sm:inline-flex">
                      {roleLabel(user.role)}
                    </Badge>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                    <LogOut className="h-4 w-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>
        <main className="flex-1 bg-muted/30 p-4 md:p-6">
          {user && isResolving ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              {mosqueGateMessage(isLoadingMosques, mosques.length)}
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
