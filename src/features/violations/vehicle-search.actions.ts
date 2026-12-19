"use server";

import { requireActionPermission } from "@/lib/auth/guard";
import { PERMISSIONS } from "@/lib/permissions";
import { searchVehiclesForViolation } from "@/features/violations/violation.service";

export async function searchViolationVehicles(query: string) {
  await requireActionPermission(PERMISSIONS.INFRACTIONS_CREATE);
  return searchVehiclesForViolation(query.slice(0, 100));
}
