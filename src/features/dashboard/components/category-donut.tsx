import { formatNumber } from "@/lib/format";
import type { CategoryShare } from "@/features/dashboard/dashboard.service";

const CIRCUMFERENCE = 2 * Math.PI * 38;
const segmentClasses = ["stroke-chart-1", "stroke-chart-2", "stroke-chart-3", "stroke-chart-4"];
const dotClasses = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4"];

type CategoryDonutProps = {
  categories: CategoryShare[];
  total: number;
};

export function CategoryDonut({ categories, total }: CategoryDonutProps) {
  const segments = categories.reduce<
    Array<CategoryShare & { startOffset: number; length: number }>
  >((accumulator, category) => {
    const previous = accumulator[accumulator.length - 1];
    const startOffset = previous
      ? previous.startOffset + previous.length
      : 0;
    const length = (category.percentage / 100) * CIRCUMFERENCE;

    return [...accumulator, { ...category, startOffset, length }];
  }, []);

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="relative flex size-32 shrink-0 items-center justify-center self-center sm:self-auto">
        <svg
          viewBox="0 0 100 100"
          className="size-32 -rotate-90"
          role="img"
          aria-label={`Répartition des infractions : ${categories
            .map((category) => `${category.name} ${category.percentage} %`)
            .join(", ")}`}
        >
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            strokeWidth="12"
            className="stroke-muted"
          />
          {segments.map((segment, index) => (
            <circle
              key={segment.name}
              cx="50"
              cy="50"
              r="38"
              fill="none"
              strokeWidth="12"
              strokeDasharray={`${segment.length} ${CIRCUMFERENCE - segment.length}`}
              strokeDashoffset={-segment.startOffset}
              strokeLinecap="butt"
              className={segmentClasses[index % segmentClasses.length]}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-semibold text-foreground tabular-nums">
            {formatNumber(total)}
          </span>
          <span className="text-[10px] text-muted-foreground">Total</span>
        </div>
      </div>

      <ul className="flex min-w-0 flex-1 flex-col gap-2.5">
        {categories.map((category, index) => (
          <li
            key={category.name}
            className="flex items-center justify-between gap-2"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={`size-2.5 shrink-0 rounded-full ${dotClasses[index % dotClasses.length]}`}
                aria-hidden="true"
              />
              <span className="truncate text-xs text-foreground">
                {category.name}
              </span>
            </span>
            <span className="shrink-0 text-[11px] font-medium text-foreground tabular-nums">
              {category.percentage.toLocaleString("fr-FR")} %
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
