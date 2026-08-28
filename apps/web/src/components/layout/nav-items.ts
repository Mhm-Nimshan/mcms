import type { Role } from "@mcms/shared";
import { LayoutDashboard, Users, HandCoins, Landmark, ClipboardList } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/families", label: "Families", icon: Users },
  { href: "/collections", label: "Collections", icon: HandCoins },
  {
    href: "/finance",
    label: "Finance",
    icon: Landmark,
  },
  { href: "/reports", label: "Reports", icon: ClipboardList },
];
