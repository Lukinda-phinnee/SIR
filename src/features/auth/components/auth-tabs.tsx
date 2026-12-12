import Link from "next/link";
import { cn } from "@/lib/utils";

type AuthTabsProps = {
  active: "login" | "register";
};

const tabs = [
  { key: "login", label: "Connexion", href: "/login" },
  { key: "register", label: "Inscription", href: "/register" },
] as const;

export function AuthTabs({ active }: AuthTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Mode d'authentification"
      className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-background p-1"
    >
      {tabs.map((tab) => {
        const selected = tab.key === active;

        return (
          <Link
            key={tab.key}
            href={tab.href}
            role="tab"
            aria-selected={selected}
            aria-controls={`panel-${tab.key}`}
            className={cn(
              "inline-flex h-9 items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
