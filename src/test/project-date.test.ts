import { describe, expect, it } from "vitest";
import { changeProjectDate, changeProjectTime } from "@/lib/project-date";

describe("Project date and time", () => {
  it("changes the calendar date while preserving the entered time", () => {
    expect(changeProjectDate("2026-12-08T17:58", new Date(2026, 11, 15))).toBe("2026-12-15T17:58");
  });
  it("changes the time while preserving the calendar date", () => {
    expect(changeProjectTime("2026-12-08T17:58", "09:30")).toBe("2026-12-08T09:30");
  });
  it("does not replace a timestamp with an invalid time", () => {
    expect(changeProjectTime("2026-12-08T17:58", "25:30")).toBe("2026-12-08T17:58");
  });
});