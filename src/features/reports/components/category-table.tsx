import { formatNumber } from "@/lib/format";

import type { ReportCategoryStat } from "../report.service";

export function CategoryTable({
  categories,
}: {
  categories: ReportCategoryStat[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              Rang
            </th>
            <th className="h-9 px-3 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              Catégorie
            </th>
            <th className="h-9 px-3 text-right text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              Infractions
            </th>
            <th className="h-9 px-3 text-right text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              Part
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category, index) => (
            <tr
              key={category.id}
              className="border-b border-border last:border-0"
            >
              <td className="px-3 py-2.5 text-[11px] tabular-nums text-muted-foreground">
                {index + 1}
              </td>
              <td className="px-3 py-2.5 font-medium text-foreground">
                {category.name}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {formatNumber(category.count)}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                {category.percentage} %
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
