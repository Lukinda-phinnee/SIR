"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { SigsirLogo } from "@/components/brand/sigsir-logo";
import {
  getNavigationForRole,
  isNavItemActive,
  type NavGroup,
} from "@/components/layout/nav-config";
import type { Role } from "@/types/domain";
import { cn } from "@/lib/utils";

type SidebarContentsProps = {
  role: Role;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  showCollapseControl?: boolean;
};

export function SidebarContents({
  role,
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  showCollapseControl = true,
}: SidebarContentsProps) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const groups = useMemo(() => getNavigationForRole(role), [role]);

  const filteredGroups: NavGroup[] = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return groups;

    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          item.label.toLowerCase().includes(normalized),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, query]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-sidebar-border",
          collapsed ? "justify-center px-3" : "justify-between px-4",
        )}
      >
        <Link
          href={role === "DRIVER" ? "/espace-conducteur" : "/dashboard"}
          onClick={onNavigate}
          className="flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="SIGSIR — Accueil"
        >
          {collapsed ? (
            <SigsirLogo />
          ) : (
            <div className="flex items-center gap-2.5">
              <SigsirLogo />
              <div className="flex flex-col">
                <span className="text-[15px] leading-5 font-semibold tracking-tight text-foreground">
                  SIGSIR
                </span>
                <span className="text-[11px] leading-4 text-muted-foreground">
                  Gestion routière
                </span>
              </div>
            </div>
          )}
        </Link>
      </div>

      {!collapsed ? (
        <div className="px-2 pt-4 pb-1">
          <label className="relative flex w-full items-center">
            <span className="sr-only">Filtrer le menu</span>
            <Search
              className="pointer-events-none absolute left-3 size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un module…"
              className="h-8 w-full rounded-md border border-transparent bg-background pr-2 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary-container focus:outline-none"
            />
          </label>
        </div>
      ) : null}

      <nav
        aria-label="Navigation principale"
        className="scrollbar-subtle min-h-0 flex-1 overflow-y-auto px-2 py-3"
      >
        <div className="flex flex-col gap-5">
          {filteredGroups.map((group) => (
            <div key={group.label} className="flex flex-col gap-1">
              {!collapsed ? (
                <span className="px-2 pb-1 text-[11px] font-medium tracking-[0.02em] text-muted-foreground">
                  {group.label}
                </span>
              ) : (
                <span className="sr-only">{group.label}</span>
              )}

              {group.items.map((item) => {
                const active = isNavItemActive(pathname, item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group flex items-center rounded-md text-[13px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                      collapsed
                        ? "h-10 justify-center px-0"
                        : "h-9 gap-2.5 px-2.5",
                      active
                        ? "bg-primary-container text-on-primary-container"
                        : "text-muted-foreground hover:bg-background hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <span className={collapsed ? "sr-only" : "truncate"}>
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}

          {filteredGroups.length === 0 ? (
            <p className="px-2 text-xs leading-5 text-muted-foreground">
              Aucun module ne correspond à cette recherche.
            </p>
          ) : null}
        </div>
      </nav>

      <div
        className={cn(
          "shrink-0 border-t border-sidebar-border",
          collapsed ? "flex flex-col items-center gap-2 p-2" : "p-3",
        )}
      >
        {showCollapseControl && onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              "inline-flex items-center rounded-md text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              collapsed
                ? "size-9 justify-center"
                : "h-8 w-full gap-2 px-2",
            )}
            aria-label={
              collapsed
                ? "Déployer la navigation latérale"
                : "Réduire la navigation latérale"
            }
            title={
              collapsed
                ? "Déployer la navigation latérale"
                : "Réduire la navigation latérale"
            }
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden="true" />
            )}
            {!collapsed ? <span>Réduire le menu</span> : null}
          </button>
        ) : null}

        <div
          className={cn(
            "mt-2 flex items-center",
            collapsed ? "justify-center" : "justify-between",
          )}
        >
          {!collapsed ? (
            <span className="text-[10px] leading-4 text-muted-foreground">
              Prototype éducatif
            </span>
          ) : null}
          <span
            className="inline-flex items-center gap-1.5"
            title="Application active"
          >
            <span
              className="size-1.5 rounded-full bg-success"
              aria-hidden="true"
            />
            <span
              className={cn(
                "text-[10px] leading-4 text-muted-foreground",
                collapsed && "sr-only",
              )}
            >
              Actif
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
