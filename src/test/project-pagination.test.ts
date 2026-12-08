import { describe, expect, it } from "vitest";
import { paginateProjects } from "@/lib/project-pagination";

describe("dashboard project pagination", () => {
  const projects = Array.from({ length: 12 }, (_, i) => i + 1);

  it("shows five projects per page, with the remaining projects on the last page", () => {
    expect(paginateProjects(projects, 1).items).toEqual([1, 2, 3, 4, 5]);
    expect(paginateProjects(projects, 2).items).toEqual([6, 7, 8, 9, 10]);
    expect(paginateProjects(projects, 3)).toEqual({ page: 3, pageCount: 3, items: [11, 12], start: 11, end: 12 });
  });

  it("keeps pages in range after filtering or removing projects", () => {
    expect(paginateProjects([1, 2], 3).page).toBe(1);
    expect(paginateProjects(projects, -1).page).toBe(1);
    expect(paginateProjects([], 9)).toEqual({ page: 1, pageCount: 1, items: [], start: 0, end: 0 });
  });
});