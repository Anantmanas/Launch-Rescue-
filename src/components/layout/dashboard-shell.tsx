"use client";

import * as React from "react";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { DashboardTopBar } from "@/components/layout/dashboard-topbar";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { PageTransition } from "@/components/motion/page-transition";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import type { User } from "@/lib/types";

interface DashboardShellProps {
  user: User;
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-surface">
      <ScrollProgress />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <DashboardSidebar isAdmin={user.role === "admin"} />
      </aside>

      <div className="lg:pl-64">
        <DashboardTopBar user={user} onOpenMenu={() => setOpen(true)} />

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="left"
            className="w-64 border-r border-panel-fg/12 bg-panel p-0 text-panel-fg"
          >
            <SheetTitle className="sr-only">Dashboard navigation</SheetTitle>
            <DashboardSidebar
              isAdmin={user.role === "admin"}
              onNavigate={() => setOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <main className="px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <PageTransition>
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
