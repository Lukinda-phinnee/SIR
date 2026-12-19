"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { normalizePlate } from "@/features/vehicles/vehicle-utils";

export function VehiclePlateSearch({ initialValue }: { initialValue: string }) {
  const [plate, setPlate] = useState(() => normalizePlate(initialValue));
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("plate");
      params.delete("page");
      if (plate.trim()) params.set("q", plate.trim());
      else params.delete("q");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [pathname, plate, router, searchParams]);

  return (
    <form
      method="get"
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4"
    >
      <label
        htmlFor="plate-search"
        className="w-full text-left text-sm font-semibold text-foreground"
      >
        Immatriculation
      </label>
      <div className="relative w-full">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="plate-search"
          name="q"
          type="search"
          value={plate}
          onChange={(event) => setPlate(event.target.value.toUpperCase())}
          placeholder="Ex. 4821 AB 01 ou AB 482"
          className="h-14 w-full rounded-xl border-2 border-blue-300 bg-blue-50 px-4 pl-12 text-left text-lg font-mono uppercase text-slate-950 placeholder:text-slate-500 shadow-inner shadow-blue-900/[0.04] focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500/30 dark:border-blue-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-400"
          autoComplete="off"
        />
      </div>
      <Button
        type="submit"
        className="h-12 w-full gap-2 rounded-xl bg-slate-950 text-base font-semibold text-white shadow-sm hover:bg-slate-800"
      >
        <Search className="size-4" aria-hidden="true" />
        Rechercher
      </Button>
      {initialValue ? (
        <Button
          asChild
          variant="ghost"
          className="h-10 w-full rounded-lg text-muted-foreground"
        >
          <Link href="/vehicules">Effacer la recherche</Link>
        </Button>
      ) : null}
    </form>
  );
}
