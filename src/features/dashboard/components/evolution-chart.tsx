"use client";

import { useState } from "react";
import { formatNumber } from "@/lib/format";
import type { TrendPoint } from "@/features/dashboard/dashboard.service";
import { cn } from "@/lib/utils";

type EvolutionChartProps = {
  data: TrendPoint[];
};

export function EvolutionChart({ data }: EvolutionChartProps) {
  const [activeIndex, setActiveIndex] = useState(
    Math.max(0, data.length - 1),
  );

  const maximum = Math.max(
    1,
    ...data.flatMap((point) => [point.recorded, point.paid]),
  );
  const axisMaximum = Math.max(5, Math.ceil(maximum / 5) * 5);
  const ticks = [axisMaximum, Math.round(axisMaximum * 0.75), Math.round(axisMaximum * 0.5), Math.round(axisMaximum * 0.25), 0];
  const active = data[activeIndex];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2.5">
        <div className="flex h-48 shrink-0 flex-col justify-between py-0 text-right">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="text-[10px] leading-none text-muted-foreground tabular-nums"
            >
              {tick}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-48 border-b border-border">
            <div
              className="pointer-events-none absolute inset-0 flex flex-col justify-between"
              aria-hidden="true"
            >
              {[0, 1, 2, 3].map((line) => (
                <div
                  key={line}
                  className="w-full border-t border-dashed border-border/80"
                />
              ))}
              <div />
            </div>

            <div className="absolute inset-0 flex items-end gap-2 px-1 sm:gap-4">
              {data.map((point, index) => {
                const selected = index === activeIndex;
                return (
                  <button
                    key={point.key}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => setActiveIndex(index)}
                    aria-label={`${point.label} : ${formatNumber(point.recorded)} infractions enregistrées, ${formatNumber(point.paid)} réglées`}
                    className="group flex h-full flex-1 items-end justify-center gap-1 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <span
                      className={cn(
                        "w-3 rounded-t-sm bg-primary transition-opacity sm:w-4",
                        selected ? "opacity-100" : "opacity-75 group-hover:opacity-100",
                      )}
                      style={{
                        height: `${(point.recorded / axisMaximum) * 100}%`,
                        minHeight: point.recorded > 0 ? "3px" : "0px",
                      }}
                    />
                    <span
                      className={cn(
                        "w-3 rounded-t-sm bg-success transition-opacity sm:w-4",
                        selected ? "opacity-100" : "opacity-75 group-hover:opacity-100",
                      )}
                      style={{
                        height: `${(point.paid / axisMaximum) * 100}%`,
                        minHeight: point.paid > 0 ? "3px" : "0px",
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2 flex gap-2 px-1 sm:gap-4">
            {data.map((point, index) => (
              <span
                key={point.key}
                className={cn(
                  "flex-1 text-center text-[10px] whitespace-nowrap capitalize",
                  index === activeIndex
                    ? "font-medium text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {point.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background px-3 py-2"
        aria-live="polite"
      >
        <span className="text-[11px] font-medium text-foreground capitalize">
          {active?.label}
        </span>
        <span className="flex items-center gap-3 text-[11px] text-muted-foreground tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-primary" aria-hidden="true" />
            {formatNumber(active?.recorded ?? 0)} enregistrées
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-success" aria-hidden="true" />
            {formatNumber(active?.paid ?? 0)} réglées
          </span>
        </span>
      </div>
    </div>
  );
}
