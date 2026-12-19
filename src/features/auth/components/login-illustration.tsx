"use client";

import { ViarouteLogo } from "@/components/brand/viaroute-logo";
import { cn } from "@/lib/utils";

export function LoginIllustration({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center bg-cover bg-center",
        className,
      )}
      style={{ backgroundImage: "url(/assets/violation-detection-at-intersections.png)" }}
      aria-hidden="true"
    >
      {/* Very subtle dark overlay only on the left portion for text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-transparent to-transparent" />

      {/* Minimal content */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-8 text-center">
        {/* Logo */}
        <div className="flex flex-col items-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur-sm">
            <ViarouteLogo size={40} />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">VIAROUTE</span>
        </div>

        {/* Minimal tagline */}
        <p className="max-w-sm text-base font-light text-white/90 leading-relaxed">
          Gestion intelligente des infractions routières
        </p>
      </div>
    </div>
  );
}