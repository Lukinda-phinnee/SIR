"use client";

import { useActionState } from "react";
import {
  Ban,
  Loader2,
  MessageSquareWarning,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { FieldError, FormAlert } from "@/components/shared/form-alert";
import type { ViolationStatus } from "@/types/domain";
import {
  cancelViolationAction,
  disputeViolationAction,
  resolveDisputeAction,
} from "@/features/violations/violation.actions";

type ViolationStatusActionsProps = {
  violationId: string;
  status: ViolationStatus;
  referenceNumber: string;
  canCancel: boolean;
  canDispute: boolean;
};

export function ViolationStatusActions({
  violationId,
  status,
  referenceNumber,
  canCancel,
  canDispute,
}: ViolationStatusActionsProps) {
  const [cancelState, cancelAction, cancelPending] = useActionState(
    cancelViolationAction,
    undefined,
  );
  const [disputeState, disputeAction, disputePending] = useActionState(
    disputeViolationAction,
    undefined,
  );
  const [resolveState, resolveAction, resolvePending] = useActionState(
    resolveDisputeAction,
    undefined,
  );

  const cancelErrors = cancelState?.fieldErrors;
  const disputeErrors = disputeState?.fieldErrors;
  const resolveErrors = resolveState?.fieldErrors;

  const cancellable = status === "PENDING" || status === "DISPUTED";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canDispute && status === "PENDING" ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="h-10 gap-2 rounded-lg border-amber-200 bg-white text-amber-900 hover:bg-amber-50"
            >
              <MessageSquareWarning className="size-4" aria-hidden="true" />
              Contester
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Enregistrer une contestation</AlertDialogTitle>
              <AlertDialogDescription>
                L&apos;infraction {referenceNumber} passera au statut contesté.
                Expliquez le motif pour la traçabilité.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <form action={disputeAction} className="flex flex-col gap-3">
              <input type="hidden" name="violationId" value={violationId} />
              <FormAlert message={disputeState?.error} />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="dispute-reason">Motif de la contestation</Label>
                <Textarea
                  id="dispute-reason"
                  name="reason"
                  rows={4}
                  required
                  minLength={5}
                  maxLength={500}
                  disabled={disputePending}
                  aria-invalid={Boolean(disputeErrors?.reason?.length)}
                  aria-describedby={
                    disputeErrors?.reason?.length
                      ? "dispute-reason-error"
                      : undefined
                  }
                />
                <FieldError
                  messages={disputeErrors?.reason}
                  id="dispute-reason-error"
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={disputePending}>
                  Annuler
                </AlertDialogCancel>
                <Button
                  type="submit"
                  className="h-9 rounded-lg"
                  disabled={disputePending}
                >
                  {disputePending ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <MessageSquareWarning
                      className="size-4"
                      aria-hidden="true"
                    />
                  )}
                  Enregistrer la contestation
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}

      {canDispute && status === "DISPUTED" ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="h-10 gap-2 rounded-lg border-white/30 bg-white text-blue-800 hover:bg-blue-50 hover:text-blue-900"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Clore le litige
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clore la contestation</AlertDialogTitle>
              <AlertDialogDescription>
                L&apos;infraction {referenceNumber} repassera au statut en
                attente. Ajoutez une note de clôture.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <form action={resolveAction} className="flex flex-col gap-3">
              <input type="hidden" name="violationId" value={violationId} />
              <FormAlert message={resolveState?.error} />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="resolve-reason">Note de clôture</Label>
                <Textarea
                  id="resolve-reason"
                  name="reason"
                  rows={4}
                  required
                  minLength={5}
                  maxLength={500}
                  disabled={resolvePending}
                  aria-invalid={Boolean(resolveErrors?.reason?.length)}
                  aria-describedby={
                    resolveErrors?.reason?.length
                      ? "resolve-reason-error"
                      : undefined
                  }
                />
                <FieldError
                  messages={resolveErrors?.reason}
                  id="resolve-reason-error"
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={resolvePending}>
                  Annuler
                </AlertDialogCancel>
                <Button
                  type="submit"
                  className="h-9 rounded-lg"
                  disabled={resolvePending}
                >
                  {resolvePending ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <RotateCcw className="size-4" aria-hidden="true" />
                  )}
                  Clore la contestation
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}

      {canCancel && cancellable ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="h-10 gap-2 rounded-lg border-red-200 bg-white text-red-700 hover:bg-red-50"
            >
              <Ban className="size-4" aria-hidden="true" />
              Annuler l&apos;infraction
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Annuler cette infraction ?</AlertDialogTitle>
              <AlertDialogDescription>
                L&apos;infraction {referenceNumber} restera dans
                l&apos;historique avec le statut annulé. Indiquez le motif
                d&apos;annulation.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <form action={cancelAction} className="flex flex-col gap-3">
              <input type="hidden" name="violationId" value={violationId} />
              <FormAlert message={cancelState?.error} />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cancel-reason">Motif d&apos;annulation</Label>
                <Textarea
                  id="cancel-reason"
                  name="reason"
                  rows={4}
                  required
                  minLength={5}
                  maxLength={500}
                  disabled={cancelPending}
                  aria-invalid={Boolean(cancelErrors?.reason?.length)}
                  aria-describedby={
                    cancelErrors?.reason?.length
                      ? "cancel-reason-error"
                      : undefined
                  }
                />
                <FieldError
                  messages={cancelErrors?.reason}
                  id="cancel-reason-error"
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={cancelPending}>
                  Retour
                </AlertDialogCancel>
                <Button
                  type="submit"
                  variant="destructive"
                  className="h-9 rounded-lg"
                  disabled={cancelPending}
                >
                  {cancelPending ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Ban className="size-4" aria-hidden="true" />
                  )}
                  Annuler définitivement
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
