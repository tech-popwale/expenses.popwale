import { describe, expect, it } from "vitest";
import { entryTotal, summarize } from "@/lib/calc";

const e = (c: string, name: string, price: number | string, quantity: number | string) => ({ expense_category: c, name, price, quantity });

describe("calculations", () => {
  it("entry total is price x quantity", () => expect(entryTotal(e("labour", "a", 250, 4))).toBe(1000));
  it("incomplete entries do not count", () => expect(entryTotal(e("labour", "", 250, 4))).toBe(0));
  it("sums categories, total, profit and margin", () => {
    const s = summarize(10000, [e("labour", "a", 100, 2), e("labour", "b", 50, 1), e("board", "c", 1000, 3)]);
    expect(s.byCategory["labour"]).toBe(250);
    expect(s.totalExpenses).toBe(3250);
    expect(s.netProfit).toBe(6750);
    expect(s.margin).toBeCloseTo(67.5);
  });
  it("negative profit is a loss", () => expect(summarize(100, [e("other", "x", 200, 1)]).netProfit).toBe(-100));
  it("a project without an amount counts as zero with no margin", () => {
    const s = summarize(null, [e("other", "x", 200, 1)]);
    expect(s.projectAmount).toBe(0);
    expect(s.netProfit).toBe(-200);
    expect(s.margin).toBeNull();
  });
  it("margin is N/A when amount is zero", () => expect(summarize(0, []).margin).toBeNull());
});
