import { AppError } from "@/lib/errors";
import type { MutationFormState } from "@/lib/action-state";

export function mutationErrorState(
  error: unknown,
  fallback: string,
): MutationFormState {
  if (error instanceof AppError) {
    return { error: error.safeMessage };
  }

  console.error("[VIAROUTE] Échec d'une opération métier", error);
  return { error: fallback };
}
