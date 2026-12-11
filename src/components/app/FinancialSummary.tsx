import { useLanguage } from "@/lib/language";
import type React from "react";
import { Money } from "./Money";
import { CATEGORIES, summarize, type ExpenseLike } from "@/lib/calc";
import { FinancialBreakdown } from "./FinancialBreakdown";

export function FinancialSummary({ amount, expenses, showChart = false }: { amount: number | string | null; expenses: ExpenseLike[]; showChart?: boolean }) {
  const { t, language, locale, errorText } = useLanguage();
  const s = summarize(amount, expenses);
  return (
    <section className="rounded-3xl border border-border bg-card p-4 sm:p-6">
      <h2 className="mb-4 text-lg">{t("Financial Summary")}</h2>
      <dl className="space-y-2 text-sm">
        <Row label={t("Total Project Amount")} value={<Money value={s.projectAmount} />} />
        <div className="my-3 border-t border-border" />
        {CATEGORIES.map((c) => (
          <Row key={c.key} label={t(c.label)} value={<Money value={s.byCategory[c.key] ?? 0} />} light />
        ))}
        <div className="my-3 border-t border-border" />
        <Row label={t("Total Expenses")} value={<Money value={s.totalExpenses} />} />
        <Row label={t("Net Profit")} value={<Money value={s.netProfit} />} tone={s.netProfit < 0 ? "text-destructive" : "text-primary"} big />
        <Row label={t("Profit Margin")} value={s.margin === null ? t("N/A") : `${s.margin.toFixed(1)}%`} />
      </dl>
      {showChart && <FinancialBreakdown summary={s} />}
    </section>
  );
}

function Row({ label, value, light, tone, big }: { label: string; value: React.ReactNode; light?: boolean; tone?: string; big?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={light ? "font-light text-muted-foreground" : ""}>{label}</dt>
      <dd className={`shrink-0 text-right ${light ? "font-light" : ""} ${tone ?? ""} ${big ? "text-lg" : ""}`}>{value}</dd>
    </div>
  );
}
