import type { ReactNode } from "react";
import { AuthTabs } from "@/features/auth/components/auth-tabs";
import { cn } from "@/lib/utils";

type AuthPanelProps = {
  activeTab: "login" | "register";
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
};

export function AuthPanel({
  activeTab,
  title,
  description,
  children,
  className,
}: AuthPanelProps) {
  return (
    <section
      aria-label={title}
      className={cn(
        "w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-8",
        className,
      )}
    >
      <AuthTabs active={activeTab} />

      <div className="mt-6 flex flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-[-0.4px] text-foreground">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground text-pretty">
          {description}
        </p>
      </div>

      <div className="mt-6">{children}</div>
    </section>
  );
}
