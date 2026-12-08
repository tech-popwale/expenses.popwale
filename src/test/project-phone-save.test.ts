import { expect, it, vi } from "vitest";
import { saveProject, type ProjectInput } from "@/lib/projects";

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));

it("rejects non-10-digit phone numbers before any saved project writes", async () => {
  const project: ProjectInput = {
    project_name: null, project_timestamp: "2026-12-08T12:00:00.000Z", client_name: "Sample Client",
    phone_number: "98765432101", address: null, interior: null, interior_name: null,
    project_type: "commercial", other_project_type: null, city: null, project_amount: 1000,
    total_sqft: null, source: null, gst_status: "without_gst",
  };
  await expect(saveProject(null, project, [])).rejects.toThrow("Phone number must contain exactly 10 digits");
  expect(from).not.toHaveBeenCalled();
});