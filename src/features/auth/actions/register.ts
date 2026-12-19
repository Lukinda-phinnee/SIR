"use server";

import type { AuthFormState } from "@/features/auth/types";

/** Public account creation is disabled; internal accounts are admin-managed. */
export async function registerAction(
  _previousState: AuthFormState,
  _formData: FormData,
): Promise<AuthFormState> {
  void _previousState;
  void _formData;
  return {
    error:
      "L'inscription en ligne est désactivée. Contactez l'administration pour obtenir un compte.",
  };
}
