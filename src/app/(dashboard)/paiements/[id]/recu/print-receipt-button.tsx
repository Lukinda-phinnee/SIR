"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintReceiptButton() {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="h-9 gap-2 rounded-lg px-3.5 text-[13px] print:hidden"
    >
      <Printer className="size-4" aria-hidden="true" />
      Imprimer le reçu
    </Button>
  );
}
