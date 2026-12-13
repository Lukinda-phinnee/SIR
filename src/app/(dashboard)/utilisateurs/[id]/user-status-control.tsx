"use client";

import { useActionState } from "react";
import { Loader2, Power, RotateCcw } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { setUserActiveAction } from "@/features/users/user.actions";

type UserStatusControlProps = {
  userId: string;
  userName: string;
  isActive: boolean;
};

export function UserStatusControl({
  userId,
  userName,
  isActive,
}: UserStatusControlProps) {
  const [state, formAction, pending] = useActionState(
    setUserActiveAction,
    undefined,
  );

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant={isActive ? "outline" : "default"}
          className={
            isActive
              ? "h-9 gap-2 rounded-lg border-danger/30 text-danger hover:bg-danger-container hover:text-danger"
              : "h-9 gap-2 rounded-lg bg-primary hover:bg-primary-hover"
          }
        >
          {isActive ? (
            <Power className="size-4" aria-hidden="true" />
          ) : (
            <RotateCcw className="size-4" aria-hidden="true" />
          )}
          {isActive ? "Désactiver le compte" : "Réactiver le compte"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isActive ? "Désactiver ce compte ?" : "Réactiver ce compte ?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isActive
              ? `Le compte de ${userName} ne pourra plus se connecter et toutes ses sessions actives seront révoquées. Les données métier associées sont conservées.`
              : `Le compte de ${userName} pourra à nouveau se connecter avec ses identifiants existants.`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="userId" value={userId} />
          <input
            type="hidden"
            name="isActive"
            value={isActive ? "false" : "true"}
          />

          {state?.error ? (
            <p
              role="alert"
              className="rounded-lg border border-danger/20 bg-danger-container px-3 py-2 text-[11px] text-danger"
            >
              {state.error}
            </p>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Annuler</AlertDialogCancel>
            <Button
              type="submit"
              variant={isActive ? "destructive" : "default"}
              disabled={pending}
              className="gap-2"
            >
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {pending
                ? "Traitement…"
                : isActive
                  ? "Désactiver"
                  : "Réactiver"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
