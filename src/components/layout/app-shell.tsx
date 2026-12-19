"use client";

import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { SidebarContents } from "@/components/layout/sidebar-contents";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Actor } from "@/types/domain";
import { cn } from "@/lib/utils";

type AppShellProps = {
  user: Actor;
  children: ReactNode;
};

export function AppShell({ user, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleCollapsed() {
    setCollapsed((previous) => !previous);
  }

  function closeMobile() {
    setMobileOpen(false);
  }

  return (
    <div className="flex h-dvh min-h-dvh w-full overflow-hidden bg-background print:h-auto print:min-h-0 print:overflow-visible">
      <aside
        className={cn(
          "hidden h-full shrink-0 overflow-hidden border-r border-slate-800 bg-slate-950 transition-[width] duration-200 ease-out lg:flex print:hidden",
          collapsed ? "w-[72px]" : "w-[240px]",
        )}
        aria-label="Navigation latérale"
      >
        <SidebarContents
          role={user.role}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[280px] gap-0 border-slate-800 bg-slate-950 p-0 text-white sm:max-w-[280px]"
        >
          <SheetTitle className="sr-only">Navigation principale</SheetTitle>
          <SheetClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-4 right-2 z-10 text-slate-300 hover:text-white"
              aria-label="Fermer le menu"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </SheetClose>
          <SidebarContents
            role={user.role}
            onNavigate={closeMobile}
            showCollapseControl={false}
          />
        </SheetContent>
      </Sheet>

      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col print:h-auto print:overflow-visible">
        <div className="z-30 shrink-0 print:hidden">
          <Topbar
            user={user}
            onOpenMobile={() => setMobileOpen(true)}
          />
        </div>
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-4 sm:px-4 lg:px-4 lg:py-5 print:overflow-visible print:p-0">
          <div className="w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
