"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintNoticeButton() {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="noPrint h-9 gap-2 rounded-lg"
    >
      <Printer className="size-4" aria-hidden="true" />
      Imprimer
    </Button>
  );
}
