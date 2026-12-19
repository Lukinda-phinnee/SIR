"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { ViarouteLogo } from "@/components/brand/viaroute-logo";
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
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col bg-slate-950 font-sans text-white">
      <div
        className={cn(
          "flex h-16 w-full shrink-0 items-center border-b border-slate-800",
          collapsed ? "justify-center px-3" : "justify-between px-4",
        )}
      >
        <Link
          href={role === "FINANCE" ? "/paiements" : "/dashboard"}
          onClick={onNavigate}
          className="flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-blue-300"
          aria-label="VIAROUTE — Accueil"
        >
          {collapsed ? (
            <span className="flex size-10 items-center justify-center rounded-lg bg-white p-1.5 shadow-sm"><ViarouteLogo size={28} /></span>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-lg bg-white p-1.5 shadow-sm"><ViarouteLogo size={28} /></span>
              <div className="flex flex-col">
                <span className="text-base leading-5 font-semibold tracking-tight text-white">
                  VIAROUTE
                </span>
                <span className="text-xs leading-4 text-slate-300">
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
              className="pointer-events-none absolute left-3 size-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un module…"
              className="h-9 w-full rounded-md border border-slate-700 bg-slate-900 pr-2 pl-8 text-sm text-white placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 focus:outline-none"
            />
          </label>
        </div>
      ) : null}

      <nav
        aria-label="Navigation principale"
        className="scrollbar-subtle min-h-0 w-full flex-1 overflow-y-auto px-2 py-3"
      >
        <div className="flex flex-col gap-5">
          {filteredGroups.map((group) => (
            <div key={group.label} className="flex flex-col gap-1">
              {!collapsed ? (
                <span className="px-2 pb-1 text-xs font-medium tracking-[0.02em] text-slate-400">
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
                      "group flex w-full items-center rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-blue-300",
                      collapsed
                        ? "h-10 justify-center px-0"
                        : "h-9 gap-2.5 px-2.5",
                      active
                        ? "bg-blue-700 text-white"
                        : "text-slate-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active
                          ? "text-white"
                          : "text-slate-400 group-hover:text-white",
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
            <p className="px-2 text-sm leading-5 text-slate-300">
              Aucun module ne correspond à cette recherche.
            </p>
          ) : null}
        </div>
      </nav>

      <div
        className={cn(
          "w-full shrink-0 border-t border-slate-800",
          collapsed ? "flex flex-col items-center gap-2 p-2" : "p-3",
        )}
      >
        {showCollapseControl && onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              "inline-flex items-center rounded-md text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-blue-300",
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
            <span className="text-xs leading-4 text-slate-400">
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
                "text-xs leading-4 text-slate-400",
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
