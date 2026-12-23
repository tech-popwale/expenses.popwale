import { describe, expect, it } from "vitest";
import { reportData, reportFilename, reportRowHeight, wrapReportText } from "@/lib/project-pdf";
import type { Project } from "@/lib/projects";

const project = { project_name: "Test project", client_name: "Client", project_amount: 250000, expenses: [
  { expense_category: "channel", name: "GI Channel", quantity: 200, price: 120 },
  { expense_category: "channel", name: "Angle", quantity: 100, price: 90 },
  { expense_category: "hardware", name: "Screw", quantity: 500, price: 8 },
] } as Project;

describe("expense PDF data and layout", () => {
  it("fits at least 20 two-line entries per ordinary full table page", () => {
    expect(reportRowHeight(1)).toBe(19);
    expect(reportRowHeight(2)).toBe(30);
    expect(Math.floor((790 - 160) / reportRowHeight(2))).toBeGreaterThanOrEqual(20);
  });
  it("exports price times quantity, category subtotals and the shared profit calculation", () => {
    const { groups, summary } = reportData(project);
    expect(groups.find(g => g.key === "channel")?.total).toBe(33000);
    expect(summary.totalExpenses).toBe(37000);
    expect(summary.netProfit).toBe(213000);
    expect(summary.margin).toBeCloseTo(85.2);
  });
  it("keeps loss and missing-amount rules identical to the app", () => {
    expect(reportData({ ...project, project_amount: null }).summary).toMatchObject({ netProfit: -37000, margin: null });
    expect(reportData({ ...project, project_amount: 100 }).summary.netProfit).toBe(-36900);
  });
  it("does not drop expenses in an additional category", () => {
    const { groups, summary } = reportData({ ...project, expenses: [{ name: "Item", expense_category: "custom", price: 50, quantity: 2 }] });
    expect(groups.find(g => g.key === "custom")?.total).toBe(100);
    expect(summary.totalExpenses).toBe(100);
  });
  it("wraps long words and explicit newlines without clipping or losing characters", () => {
    const text = "A".repeat(150);
    const lines = wrapReportText(text, 20, s => s.length);
    expect(lines.every(s => s.length <= 20)).toBe(true);
    expect(lines.join("")).toBe(text);
    expect(wrapReportText("One\nTwo", 20, s => s.length)).toEqual(["One", "Two"]);
  });
  it("sanitizes download filenames without branding", () => {
    expect(reportFilename({ ...project, project_name: "Site/a:b" })).toBe("Site-a-b-expenses.pdf");
  });
});