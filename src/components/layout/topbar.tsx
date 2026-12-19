"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  BellOff,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  UserRound,
} from "lucide-react";
import { logoutAction } from "@/features/auth/actions/logout";
import {
  findActiveNavItem,
  getNavigationForRole,
} from "@/components/layout/nav-config";
import {
  getActorFullName,
  getActorInitials,
  ROLE_LABELS,
  type Actor,
} from "@/types/domain";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type TopbarProps = {
  user: Actor;
  onOpenMobile: () => void;
};

export function Topbar({ user, onOpenMobile }: TopbarProps) {
  const pathname = usePathname();
  const navGroups = getNavigationForRole(user.role);
  const active = findActiveNavItem(pathname, navGroups);
  const fullName = getActorFullName(user);
  const initials = getActorInitials(user);
  const [searchOpen, setSearchOpen] = useState(false);

  const canSearch = hasPermission(user.role, PERMISSIONS.INFRACTIONS_READ);
  const pageLabel =
    active?.item.label ??
    (pathname.startsWith("/profil") ? "Mon profil" : "VIAROUTE");

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 text-white lg:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-slate-200 hover:bg-white/10 hover:text-white lg:hidden"
          onClick={onOpenMobile}
          aria-label="Ouvrir le menu de navigation"
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>

        <nav aria-label="Fil d'Ariane" className="min-w-0">
          <ol className="flex min-w-0 items-center gap-1.5">
            {active ? (
              <>
                <li className="hidden text-xs text-slate-400 sm:block">
                  {active.group.label}
                </li>
                <li
                  aria-hidden="true"
                  className="hidden text-xs text-slate-500 sm:block"
                >
                  /
                </li>
              </>
            ) : null}
            <li
              aria-current="page"
              className="truncate text-sm font-medium text-white"
            >
              {pageLabel}
            </li>
          </ol>
        </nav>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {canSearch ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-slate-200 hover:bg-white/10 hover:text-white md:hidden"
              onClick={() => setSearchOpen((value) => !value)}
              aria-label="Ouvrir la recherche globale"
              aria-expanded={searchOpen}
            >
              <Search className="size-4" aria-hidden="true" />
            </Button>

            <form
              action="/infractions"
              role="search"
              className={cn(
                "relative w-64 items-center lg:w-72",
                searchOpen ? "flex" : "hidden md:flex",
              )}
            >
              <label htmlFor="global-search" className="sr-only">
                Recherche globale
              </label>
              <Search
                className="pointer-events-none absolute left-3 size-3.5 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="global-search"
                name="q"
                type="search"
                placeholder="Rechercher infraction, plaque…"
                className="h-9 rounded-lg border-slate-700 bg-slate-900 pr-3 pl-9 text-sm text-white shadow-none placeholder:text-slate-400"
              />
            </form>
          </>
        ) : null}

        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Notifications"
            >
              <Bell className="size-[18px]" aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              <span className="text-xs text-muted-foreground">
                Aucune alerte
              </span>
            </div>
            <div className="flex flex-col items-center gap-2 px-5 py-8 text-center">
              <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <BellOff className="size-4" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Aucune notification pour le moment
              </p>
              <p className="text-xs leading-4 text-muted-foreground text-pretty">
                Les alertes d&apos;échéance et de paiement seront activées avec
                le module Amendes en Phase 2.
              </p>
            </div>
          </PopoverContent>
        </Popover>

        <div className="mx-1 hidden h-6 w-px bg-slate-700 sm:block" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg p-1 text-left transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-blue-400"
              aria-label="Menu du compte"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-xs font-semibold text-on-primary-container">
                {initials}
              </span>
              <span className="hidden min-w-0 flex-col sm:flex">
                <span className="max-w-36 truncate text-sm leading-5 font-medium text-white">
                  {fullName}
                </span>
                <span className="text-xs leading-4 text-slate-300">
                  {ROLE_LABELS[user.role]}
                </span>
              </span>
              <ChevronDown
                className="hidden size-3.5 text-slate-300 sm:block"
                aria-hidden="true"
              />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="p-2">
              <span className="block truncate text-sm font-medium text-foreground">
                {fullName}
              </span>
              <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </span>
              <span className="mt-1.5 inline-flex items-center rounded-full bg-primary-container px-2 py-0.5 text-xs font-medium text-on-primary-container">
                {ROLE_LABELS[user.role]}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="gap-2 p-2 text-sm">
              <Link href="/profil">
                <UserRound className="size-4" aria-hidden="true" />
                Mon profil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-md p-2 text-left text-sm text-critical transition-colors hover:bg-critical-container focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Se déconnecter
              </button>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
