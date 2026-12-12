import { cn } from "@/lib/utils";

type SigsirLogoProps = {
  size?: number;
  className?: string;
  title?: string;
};

export function SigsirLogo({
  size = 32,
  className,
  title = "SIGSIR",
}: SigsirLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      className={cn("shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" fill="#2563EB" />
      <path
        d="M10 22V10M16 22V14M22 22V10"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="10" r="2" fill="#FFFFFF" />
    </svg>
  );
}

export function SigsirWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <SigsirLogo />
      {!compact ? (
        <div className="flex flex-col">
          <span className="text-[15px] leading-5 font-semibold tracking-tight text-foreground">
            SIGSIR
          </span>
          <span className="text-[11px] leading-4 text-muted-foreground">
            Gestion routière
          </span>
        </div>
      ) : null}
    </div>
  );
}
