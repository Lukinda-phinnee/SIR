"use client";

import { useActionState } from "react";
import { LoaderCircle, RotateCcw, TriangleAlert } from "lucide-react";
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
import { FormAlert, FieldError } from "@/components/shared/form-alert";
import { refundPaymentAction } from "@/features/payments/payment.actions";

type RefundPaymentFormProps = {
  paymentId: string;
  paymentReference: string;
  amount: string;
  idempotencyKey: string;
};

export function RefundPaymentForm({
  paymentId,
  paymentReference,
  amount,
  idempotencyKey,
}: RefundPaymentFormProps) {
  const [state, formAction, pending] = useActionState(
    refundPaymentAction,
    undefined,
  );

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-9 gap-2 rounded-lg border-destructive/30 px-3 text-[13px] text-destructive hover:bg-critical-container"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Rembourser ce paiement
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Rembourser le paiement {paymentReference} ?</AlertDialogTitle>
          <AlertDialogDescription>
            Le paiement d&apos;origine ({amount}) sera conservé. Un mouvement de
            remboursement distinct sera créé et le solde du procès-verbal sera
            recalculé. Cette opération est réservée aux administrateurs.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="paymentId" value={paymentId} />
          <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

          <FormAlert message={state?.error} />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="refund-reason" className="text-xs font-medium">
              Motif du remboursement
              <span className="text-destructive" aria-hidden="true">
                {" "}
                *
              </span>
            </label>
            <textarea
              id="refund-reason"
              name="reason"
              rows={3}
              minLength={10}
              maxLength={500}
              required
              disabled={pending}
              placeholder="Raison administrative, erreur d'encaissement, décision de justice…"
              className="w-full resize-y rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
              aria-invalid={Boolean(state?.fieldErrors?.reason)}
              aria-describedby={
                state?.fieldErrors?.reason ? "refund-reason-error" : undefined
              }
            />
            <FieldError
              id="refund-reason-error"
              messages={state?.fieldErrors?.reason}
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs">
            <input
              type="checkbox"
              name="confirmed"
              value="on"
              required
              disabled={pending}
              className="mt-0.5 size-4 rounded border-input accent-primary"
            />
            <span>
              Je confirme le remboursement intégral de ce paiement simulé et
              comprends que le procès-verbal recalculera son statut.
            </span>
          </label>
          <FieldError
            id="refund-confirmed-error"
            messages={state?.fieldErrors?.confirmed}
          />

          {state?.error ? (
            <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              En cas d&apos;échec, aucune modification financière n&apos;est
              conservée.
            </p>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={pending}>
              Annuler
            </AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              disabled={pending}
              className="h-9 gap-2 rounded-lg px-3.5 text-[13px]"
            >
              {pending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw className="size-4" aria-hidden="true" />
              )}
              {pending ? "Remboursement…" : "Confirmer le remboursement"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
