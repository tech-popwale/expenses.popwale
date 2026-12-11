import { useLanguage } from "@/lib/language";
import { useState } from "react";
import { Cell, Pie, PieChart } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { CATEGORIES, type summarize } from "@/lib/calc";
import { Money } from "./Money";

export function FinancialBreakdown({ summary }: { summary: ReturnType<typeof summarize> }) {
  const { t, language, locale, errorText } = useLanguage();
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const slices: { name: string; value: number; fill: string }[] = CATEGORIES.map((category, index) => ({
    name: t(category.label),
    value: summary.byCategory[category.key] ?? 0,
    fill: `var(--chart-${index + 1})`,
  })).filter((slice) => slice.value > 0);
  if (summary.netProfit > 0) slices.push({ name: t("Net Profit"), value: summary.netProfit, fill: "var(--chart-profit)" });
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const activeName = hovered ?? selected;
  const activeSlice = slices.find((slice) => slice.name === activeName);
  const config = { value: { label: t("Amount") } } satisfies ChartConfig;

  return (
    <div className="mt-6 border-t border-border pt-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base">{t("Financial Breakdown")}</h3>
        <span className="text-xs font-light text-muted-foreground">{t("INR")}</span>
      </div>
      {total === 0 ? <p className="mt-4 text-sm font-light text-muted-foreground">{t("No amounts recorded")}</p> : (
        <>
          <div className="relative mx-auto my-6 size-60 max-w-full">
            <ChartContainer config={config} className="aspect-square h-full w-full" role="img" aria-label={`${t("Financial breakdown")}: ${slices.map((slice) => `${slice.name} ${(slice.value / total * 100).toFixed(1)}%`).join(", ")}`}>
              <PieChart accessibilityLayer>
                <ChartTooltip
                  cursor={false}
                  position={{ x: 48, y: 76 }}
                  wrapperClassName="z-10"
                  content={({ active, payload }) => {
                    const name = payload?.[0]?.name;
                    const slice = slices.find((item) => item.name === name);
                    if (!active || !slice) return null;
                    return (
                      <div className="min-w-36 rounded-2xl border border-border bg-popover p-3 text-popover-foreground">
                        <p className="mb-1 text-xs font-light">{slice.name}</p>
                        <p className="text-sm"><Money value={slice.value} /></p>
                        <p className="mt-1 text-xs font-light text-muted-foreground">{(slice.value / total * 100).toFixed(1)}%</p>
                      </div>
                    );
                  }}
                />
                <Pie data={slices} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={76} outerRadius={108} paddingAngle={slices.length > 1 ? 1 : 0} cornerRadius={4} stroke="var(--card)" strokeWidth={2} isAnimationActive={false} onMouseEnter={(_, index) => setHovered(slices[index]?.name ?? null)} onMouseLeave={() => setHovered(null)} onClick={(_, index) => { const name = slices[index]?.name; if (name) setSelected(selected === name ? null : name); }}>
                  {slices.map((slice) => <Cell key={slice.name} fill={slice.fill} fillOpacity={activeSlice && activeName !== slice.name ? 0.3 : 1} className="cursor-pointer transition-opacity motion-reduce:transition-none" />)}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-14 text-center ${hovered ? "invisible" : ""}`} aria-live="polite">
              <span className={`text-2xl tabular-nums ${!activeSlice && summary.netProfit < 0 ? "text-destructive" : "text-foreground"}`}>
                {activeSlice ? `${(activeSlice.value / total * 100).toFixed(1)}%` : summary.margin === null ? "—" : `${summary.margin.toFixed(1)}%`}
              </span>
              <span className="mt-1 max-w-full break-words text-xs font-light text-muted-foreground">{activeSlice?.name ?? t("Profit margin")}</span>
            </div>
          </div>
          <ul className="space-y-1 text-sm">
            {slices.map((slice) => (
              <li key={slice.name}>
                <Button type="button" variant="ghost" aria-label={`${slice.name}: ${(slice.value / total * 100).toFixed(1)}%, ${t("select chart segment")}`} aria-pressed={selected === slice.name} onClick={() => setSelected(selected === slice.name ? null : slice.name)} className={`h-auto min-h-12 w-full justify-between gap-3 whitespace-normal px-2 py-2 text-sm ${selected === slice.name ? "bg-accent" : ""}`}>
                  <span className="flex min-w-0 items-center gap-2.5 text-left font-light">
                    <svg className="size-2.5 shrink-0" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="6" fill={slice.fill} /></svg>
                    <span className="break-words">{slice.name}</span>
                  </span>
                  <span className="shrink-0 text-right"><Money value={slice.value} /><span className="mt-0.5 block text-xs font-light tabular-nums text-muted-foreground">{(slice.value / total * 100).toFixed(1)}%</span></span>
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}