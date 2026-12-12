import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SearchFieldProps = {
  id: string;
  name?: string;
  placeholder?: string;
  label?: string;
  defaultValue?: string;
  className?: string;
};

export function SearchField({
  id,
  name = "q",
  placeholder = "Rechercher…",
  label = "Rechercher",
  defaultValue,
  className,
}: SearchFieldProps) {
  return (
    <div className={cn("relative w-full", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        id={id}
        name={name}
        type="search"
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="h-9 rounded-lg border-border bg-card pr-3 pl-9 text-[13px] shadow-none"
      />
    </div>
  );
}
