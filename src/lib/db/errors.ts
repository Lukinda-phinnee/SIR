type DatabaseErrorLike = {
  code?: string;
  meta?: Record<string, unknown>;
};

/**
 * Transforme les erreurs Prisma en messages sûrs pour l'utilisateur.
 * Les détails techniques restent dans les journaux serveur uniquement.
 */
export function getSafeDatabaseError(error: unknown): string {
  const candidate = error as DatabaseErrorLike | null;
  const code = candidate?.code;

  switch (code) {
    case "P2002":
      return "Cette valeur existe déjà. Vérifiez les champs uniques (e-mail, matricule, référence, plaque).";
    case "P2003":
      return "Cette opération est liée à un enregistrement existant et ne peut pas être effectuée.";
    case "P2025":
      return "L'enregistrement demandé est introuvable.";
    case "P1001":
    case "P1002":
    case "P1017":
      return "La base de données est inaccessible. Vérifiez la configuration de connexion.";
    default:
      return "Une erreur inattendue est survenue. Aucune modification n'a été enregistrée.";
  }
}

export function logServerError(context: string, error: unknown): void {
  console.error(`[VIAROUTE] ${context}`, error);
}