import { beforeEach, describe, expect, it, vi } from "vitest";
import { getStoredProjectStatuses, resolveProjectStatus, updateProjectStatus } from "@/lib/project-status";

const eqMock = vi.fn();
const updateMock = vi.fn(() => ({ eq: eqMock }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ update: updateMock }),
  },
}));

describe("Project status helpers", () => {
  beforeEach(() => {
    localStorage.clear();
    eqMock.mockReset();
    updateMock.mockClear();
  });

  it("defaults projects to in_process and resolves completed status", () => {
    expect(resolveProjectStatus({ id: "p1" }, {})).toBe("in_process");
    expect(resolveProjectStatus({ id: "p1", status: "completed" }, {})).toBe("completed");
    expect(resolveProjectStatus({ id: "p1" }, { p1: "completed" })).toBe("completed");
  });

  it("persists completed status and tolerates missing optional status column in Supabase", async () => {
    eqMock.mockResolvedValueOnce({
      error: { message: "Could not find the 'status' column of 'projects' in the schema cache" },
    });

    const result = await updateProjectStatus("proj-1", "completed");

    expect(result).toBe("completed");
    expect(getStoredProjectStatuses()["proj-1"]).toBe("completed");
    expect(updateMock).toHaveBeenCalledWith({ status: "completed" });
    expect(eqMock).toHaveBeenCalledWith("id", "proj-1");
  });
});
