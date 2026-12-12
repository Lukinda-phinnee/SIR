import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type ErrorStateProps = {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function ErrorState({
  title = "Impossible de charger les données",
  description = "Une erreur serveur ou de connexion à la base de données est survenue. Aucune donnée n'a été inventée. Réessayez ou vérifiez la configuration.",
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-xl border border-critical/20 bg-critical-container/50 p-5",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-on-critical-container">
        <TriangleAlert className="size-4" aria-hidden="true" />
        <p className="text-sm font-medium">{title}</p>
      </div>
      <p className="max-w-2xl text-xs leading-5 text-on-critical-container/80 text-pretty">
        {description}
      </p>
      {action}
    </div>
  );
}
