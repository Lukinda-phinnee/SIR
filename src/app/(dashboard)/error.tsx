"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-xl border border-critical/20 bg-critical-container/40 p-6"
    >
      <div className="flex items-center gap-2 text-on-critical-container">
        <AlertTriangle className="size-5" aria-hidden="true" />
        <h1 className="text-base font-semibold">
          Une erreur est survenue dans l&apos;espace administratif
        </h1>
      </div>
      <p className="max-w-xl text-sm leading-6 text-on-critical-container/80 text-pretty">
        La page n&apos;a pas pu être rendue. Vérifiez la connexion à la base de
        données, puis réessayez. Le détail technique est conservé dans les
        journaux serveur.
      </p>
      {error.digest ? (
        <p className="font-mono text-[11px] text-muted-foreground">
          Référence : {error.digest}
        </p>
      ) : null}
      <Button
        type="button"
        onClick={reset}
        variant="outline"
        className="h-9 gap-2 rounded-lg bg-card"
      >
        <RotateCcw className="size-4" aria-hidden="true" />
        Réessayer
      </Button>
    </div>
  );
}
