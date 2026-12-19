"use server";

import { requireActionPermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { searchDriversForViolation } from "@/features/violations/violation.service";

export async function searchViolationDrivers(query: string) {
  await requireActionPermission(PERMISSIONS.INFRACTIONS_CREATE);
  return searchDriversForViolation(query.slice(0, 100));
}
