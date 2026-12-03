"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CreditCard,
  LayoutGrid,
  LifeBuoy,
  Settings as SettingsIcon,
  ShieldCheck,
  Wrench,
  FolderOpen,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutGrid;
  exact?: boolean;
}

export const DASHBOARD_NAV: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutGrid, exact: true },
  { label: "Projects", href: "/dashboard/projects", icon: FolderOpen },
  { label: "New Repair", href: "/dashboard/new-repair", icon: Wrench },
  { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
  { label: "Support", href: "/dashboard/support", icon: LifeBuoy },
  { label: "Settings", href: "/dashboard/settings", icon: SettingsIcon },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Engineer Queue", href: "/dashboard/admin", icon: ShieldCheck },
];

interface DashboardSidebarProps {
  isAdmin?: boolean;
  onNavigate?: () => void;
}

export function DashboardSidebar({
  isAdmin = false,
  onNavigate,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  function renderNavList(items: NavItem[]) {
    return (
      <ul className="space-y-1">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "border-accent-signal bg-panel-fg/8 text-panel-fg"
                    : "border-transparent text-panel-fg/60 hover:bg-panel-fg/5 hover:text-panel-fg",
                )}
              >
                <item.icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-accent-signal" : "text-panel-fg/45",
                  )}
                  aria-hidden="true"
                />
                <span className={cn(active && "font-medium")}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="flex h-full flex-col bg-panel text-panel-fg">
      <div className="flex h-16 items-center justify-between border-b border-panel-fg/12 px-5">
        <Logo inverted href={isAdmin ? "/dashboard/admin" : "/dashboard"} />
        {isAdmin ? (
          <span className="label-mono border border-accent-signal/60 bg-accent-signal/15 px-1.5 py-0.5 text-[0.625rem] text-accent-signal">
            Admin
          </span>
        ) : null}
      </div>

      <nav aria-label="Dashboard" className="flex-1 space-y-6 px-3 py-6">
        {isAdmin ? (
          <div>
            <p className="label-mono px-2 pb-3 text-accent-signal">
              Operations
            </p>
            {renderNavList(ADMIN_NAV)}
          </div>
        ) : null}

        <div>
          <p className="label-mono px-2 pb-3 text-panel-fg/35">Workshop</p>
          {renderNavList(DASHBOARD_NAV)}
        </div>
      </nav>

      <div className="border-t border-panel-fg/12 px-5 py-5">
        <p className="label-mono text-panel-fg/35">Status</p>
        <p className="mt-2 flex items-center gap-2 text-xs text-panel-fg/70">
          <span className="size-2 bg-accent-signal" aria-hidden="true" />
          {isAdmin ? "Admin mode active" : "Engineers online"}
        </p>
      </div>
    </div>
  );
}
