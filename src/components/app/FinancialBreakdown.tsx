import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { CATEGORIES, type summarize } from "@/lib/calc";
import { Money } from "./Money";

export function FinancialBreakdown({ summary }: { summary: ReturnType<typeof summarize> }) {
  const slices: { name: string; value: number; fill: string }[] = CATEGORIES.map((category, index) => ({
    name: category.label,
    value: summary.byCategory[category.key] ?? 0,
    fill: `var(--chart-${index + 1})`,
  })).filter((slice) => slice.value > 0);
  if (summary.netProfit > 0) slices.push({ name: "Net Profit", value: summary.netProfit, fill: "var(--primary)" });
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <div className="mt-6 border-t border-border pt-6">
      <h3 className="text-base">Financial Breakdown</h3>
      {total === 0 ? <p className="mt-4 text-sm font-light text-muted-foreground">No amounts recorded</p> : (
        <>
          <div className="my-4 h-56 w-full" role="img" aria-label={`Financial breakdown: ${slices.map((slice) => `${slice.name} ${(slice.value / total * 100).toFixed(1)}%`).join(", ")}`}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={slices} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={96} stroke="var(--card)" strokeWidth={3} isAnimationActive={false}>
                  {slices.map((slice) => <Cell key={slice.name} fill={slice.fill} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-3 text-sm">
            {slices.map((slice) => (
              <li key={slice.name} className="flex items-start justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2 font-light">
                  <svg className="size-3 shrink-0" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="6" fill={slice.fill} /></svg>
                  <span>{slice.name}</span>
                </span>
                <span className="shrink-0 text-right"><Money value={slice.value} /><span className="block text-xs font-light text-muted-foreground">{(slice.value / total * 100).toFixed(1)}%</span></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}