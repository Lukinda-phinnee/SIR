import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  createHref: (page: number) => string;
  className?: string;
};

export function Pagination({
  currentPage,
  totalPages,
  createHref,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const safeCurrent = Math.min(Math.max(currentPage, 1), totalPages);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (page) =>
      page === 1 ||
      page === totalPages ||
      Math.abs(page - safeCurrent) <= 1,
  );

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-between gap-3", className)}
    >
      <p className="text-xs text-muted-foreground">
        Page {safeCurrent} sur {totalPages}
      </p>
      <div className="flex items-center gap-1">
        <Link
          href={createHref(Math.max(1, safeCurrent - 1))}
          aria-disabled={safeCurrent === 1}
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            safeCurrent === 1 && "pointer-events-none opacity-50",
          )}
          aria-label="Page précédente"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Link>

        {pages.map((page, index) => {
          const previous = pages[index - 1];
          const gap = previous !== undefined && page - previous > 1;

          return (
            <span key={page} className="flex items-center gap-1">
              {gap ? (
                <span className="px-1 text-xs text-muted-foreground">…</span>
              ) : null}
              <Link
                href={createHref(page)}
                aria-current={page === safeCurrent ? "page" : undefined}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-md border text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  page === safeCurrent
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {page}
              </Link>
            </span>
          );
        })}

        <Link
          href={createHref(Math.min(totalPages, safeCurrent + 1))}
          aria-disabled={safeCurrent === totalPages}
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            safeCurrent === totalPages && "pointer-events-none opacity-50",
          )}
          aria-label="Page suivante"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </nav>
  );
}
