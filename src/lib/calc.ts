export const CATEGORIES = [
  { key: "channel", label: "Channel" },
  { key: "hardware", label: "Hardware" },
  { key: "board", label: "Board" },
  { key: "transportation", label: "Transportation" },
  { key: "labour", label: "Labour" },
  { key: "other", label: "Other" },
] as const;
export type CategoryKey = (typeof CATEGORIES)[number]["key"];

export const PROJECT_TYPES = [
  { key: "residential", label: "Residential" },
  { key: "commercial", label: "Commercial" },
  { key: "industrial", label: "Industrial" },
  { key: "hotels", label: "Hotels" },
  { key: "other", label: "Other" },
] as const;

export interface ExpenseLike {
  expense_category: string;
  name: string;
  price: number | string | null;
  quantity: number | string | null;
}

function num(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Incomplete or invalid entries contribute 0. */
export function entryTotal(e: ExpenseLike): number {
  const p = num(e.price);
  const q = num(e.quantity);
  if (p === null || q === null || !e.name.trim()) return 0;
  return p * q;
}

export function isComplete(e: ExpenseLike): boolean {
  return !!e.name.trim() && num(e.price) !== null && num(e.quantity) !== null;
}

export function summarize(amount: number | string | null, expenses: ExpenseLike[]) {
  const projectAmount = num(amount) ?? 0;
  const byCategory: Record<string, number> = {};
  for (const c of CATEGORIES) byCategory[c.key] = 0;
  for (const e of expenses) {
    byCategory[e.expense_category] = (byCategory[e.expense_category] ?? 0) + entryTotal(e);
  }
  const totalExpenses = Object.values(byCategory).reduce((a, b) => a + b, 0);
  const netProfit = projectAmount - totalExpenses;
  const margin = projectAmount === 0 ? null : (netProfit / projectAmount) * 100;
  return { projectAmount, byCategory, totalExpenses, netProfit, margin };
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
export const formatINR = (n: number) => inr.format(n);
