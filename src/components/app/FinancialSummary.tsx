import { CATEGORIES, formatINR, summarize, type ExpenseLike } from "@/lib/calc";

export function FinancialSummary({ amount, expenses }: { amount: number | string | null; expenses: ExpenseLike[] }) {
  const s = summarize(amount, expenses);
  return (
    <section className="rounded-lg border border-border bg-card p-4 sm:p-6">
      <h2 className="mb-4 text-lg">Financial Summary</h2>
      <dl className="space-y-2 text-sm">
        <Row label="Total Project Amount" value={formatINR(s.projectAmount)} />
        <div className="my-3 border-t border-border" />
        {CATEGORIES.map((c) => (
          <Row key={c.key} label={c.label} value={formatINR(s.byCategory[c.key] ?? 0)} light />
        ))}
        <div className="my-3 border-t border-border" />
        <Row label="Total Expenses" value={formatINR(s.totalExpenses)} />
        <Row label="Net Profit" value={formatINR(s.netProfit)} tone={s.netProfit < 0 ? "text-destructive" : "text-primary"} big />
        <Row label="Profit Margin" value={s.margin === null ? "N/A" : `${s.margin.toFixed(1)}%`} />
      </dl>
    </section>
  );
}

function Row({ label, value, light, tone, big }: { label: string; value: string; light?: boolean; tone?: string; big?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={light ? "font-light text-muted-foreground" : ""}>{label}</dt>
      <dd className={`${light ? "font-light" : ""} ${tone ?? ""} ${big ? "text-lg" : ""}`}>{value}</dd>
    </div>
  );
}
