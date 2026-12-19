import { cn } from "@/lib/utils";

type ViarouteLogoProps = {
  size?: number;
  className?: string;
  title?: string;
};

export function ViarouteLogo({
  size = 32,
  className,
  title = "VIAROUTE",
}: ViarouteLogoProps) {
  return (
    <img
      src="/assets/logo.png"
      alt={title}
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      loading="eager"
    />
  );
}

export function ViarouteWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <ViarouteLogo size={28} />
      {!compact ? (
        <div className="flex flex-col">
          <span className="text-[15px] leading-5 font-semibold tracking-tight text-foreground">
            VIAROUTE
          </span>
          <span className="text-[11px] leading-4 text-muted-foreground">
            Gestion routière
          </span>
        </div>
      ) : null}
    </div>
  );
}