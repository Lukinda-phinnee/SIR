import { formatNumber } from "@/lib/format";

import type { ReportCategoryStat } from "../report.service";

export function CategoryTable({
  categories,
}: {
  categories: ReportCategoryStat[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
              Rang
            </th>
            <th className="h-11 bg-slate-900 px-3 text-xs font-semibold tracking-wide text-white uppercase">
              Catégorie
            </th>
            <th className="h-11 bg-slate-900 px-3 text-right text-xs font-semibold tracking-wide text-white uppercase">
              Infractions
            </th>
            <th className="h-11 bg-slate-900 px-3 text-right text-xs font-semibold tracking-wide text-white uppercase">
              Part
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category, index) => (
            <tr
              key={category.id}
              className="border-b border-border/70 odd:bg-white even:bg-blue-50/80 hover:bg-blue-100 dark:odd:bg-black dark:even:bg-slate-950"
            >
              <td className="px-3 py-2.5 text-sm tabular-nums text-muted-foreground">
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
