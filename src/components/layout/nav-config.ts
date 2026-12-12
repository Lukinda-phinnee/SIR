import {
  BarChart3,
  CarFront,
  ClipboardList,
  Gauge,
  History,
  IdCard,
  ReceiptText,
  Settings,
  Tags,
  UserCog,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { hasPermission, PERMISSIONS, type Permission } from "@/lib/permissions";
import type { Role } from "@/types/domain";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Pilotage",
    items: [
      {
        label: "Tableau de bord",
        href: "/dashboard",
        icon: Gauge,
        permission: PERMISSIONS.DASHBOARD_VIEW,
      },
    ],
  },
  {
    label: "Opérations",
    items: [
      {
        label: "Infractions",
        href: "/infractions",
        icon: ClipboardList,
        permission: PERMISSIONS.INFRACTIONS_READ,
      },
      {
        label: "Conducteurs",
        href: "/conducteurs",
        icon: UsersRound,
        permission: PERMISSIONS.DRIVERS_READ,
      },
      {
        label: "Véhicules",
        href: "/vehicules",
        icon: CarFront,
        permission: PERMISSIONS.VEHICLES_READ,
      },
      {
        label: "Amendes et paiements",
        href: "/amendes",
        icon: ReceiptText,
        permission: PERMISSIONS.FINES_READ,
      },
      {
        label: "Types d'infractions",
        href: "/types-infractions",
        icon: Tags,
        permission: PERMISSIONS.CATEGORIES_READ,
      },
      {
        label: "Rapports et statistiques",
        href: "/rapports",
        icon: BarChart3,
        permission: PERMISSIONS.REPORTS_READ,
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        label: "Utilisateurs",
        href: "/utilisateurs",
        icon: UserCog,
        permission: PERMISSIONS.USERS_MANAGE,
      },
      {
        label: "Journal d'activités",
        href: "/activites",
        icon: History,
        permission: PERMISSIONS.ACTIVITIES_READ,
      },
      {
        label: "Paramètres",
        href: "/parametres",
        icon: Settings,
        permission: PERMISSIONS.SETTINGS_MANAGE,
      },
    ],
  },
  {
    label: "Espace personnel",
    items: [
      {
        label: "Espace conducteur",
        href: "/espace-conducteur",
        icon: IdCard,
        permission: PERMISSIONS.DRIVER_PORTAL,
      },
    ],
  },
];

export function getNavigationForRole(role: Role): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      hasPermission(role, item.permission),
    ),
  })).filter((group) => group.items.length > 0);
}

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findActiveNavItem(
  pathname: string,
  groups: NavGroup[],
): { group: NavGroup; item: NavItem } | null {
  for (const group of groups) {
    for (const item of group.items) {
      if (isNavItemActive(pathname, item.href)) {
        return { group, item };
      }
    }
  }

  return null;
}
