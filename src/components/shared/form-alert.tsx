import { CircleAlert } from "lucide-react";

export function FormAlert({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-critical/20 bg-critical-container px-3 py-2.5 text-sm text-on-critical-container"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="text-pretty">{message}</p>
    </div>
  );
}

export function FieldError({
  messages,
  id,
}: {
  messages?: string[];
  id: string;
}) {
  if (!messages?.length) return null;

  return (
    <p id={id} className="text-xs leading-4 font-medium text-destructive">
      {messages[0]}
    </p>
  );
}
