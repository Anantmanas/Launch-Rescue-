"use client";

import * as React from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { logoutAction } from "@/app/actions/auth-actions";
import { useAuth } from "@/components/providers/auth-provider";
import type { User } from "@/lib/types";
import { DASHBOARD_NAV } from "@/components/layout/dashboard-sidebar";

interface DashboardTopBarProps {
  user: User;
  onOpenMenu: () => void;
}

function currentTitle(pathname: string): string {
  if (pathname.startsWith("/dashboard/admin")) return "Engineer Queue";
  if (pathname.startsWith("/dashboard/projects/")) return "Project Detail";
  const match = DASHBOARD_NAV.find((item) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href),
  );
  return match?.label ?? "Overview";
}

export function DashboardTopBar({ user, onOpenMenu }: DashboardTopBarProps) {
  const pathname = usePathname();
  const auth = useAuth();
  const activeUser = auth.user ?? user;
  const initials = activeUser.name
    .split(" ")
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu />
        </Button>
        <div>
          <p className="label-mono text-muted-foreground">Launch Rescue</p>
          <h1 className="text-base font-semibold tracking-tight text-fg">
            {currentTitle(pathname)}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle className="hidden sm:inline-flex" />
        <div className="hidden text-right sm:block">
          <div className="flex items-center justify-end gap-2">
            {activeUser.role === "admin" ? (
              <span className="label-mono rounded-sm border border-accent-signal/50 bg-accent-signal/10 px-1.5 py-0.5 text-[0.625rem] text-accent-signal">
                Admin
              </span>
            ) : null}
            <p className="text-sm font-medium leading-tight text-fg">
              {activeUser.name}
            </p>
          </div>
          <p className="text-xs leading-tight text-muted-foreground">
            {activeUser.email}
          </p>
        </div>
        {activeUser.avatarUrl ? (
          <Image
            src={activeUser.avatarUrl}
            alt={activeUser.name}
            width={36}
            height={36}
            unoptimized
            className="size-9 shrink-0 border border-border object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="label-mono grid size-9 shrink-0 place-items-center bg-panel text-panel-fg"
          >
            {initials}
          </span>
        )}
        <form action={logoutAction}>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="h-9 rounded-sm border-line-strong/25 bg-transparent hover:bg-surface-sunken/60 hover:text-fg"
            aria-label="Log out"
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Log out</span>
          </Button>
        </form>
      </div>
    </header>
  );
}
