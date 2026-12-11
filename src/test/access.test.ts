import { describe, expect, it } from "vitest";
import { accessDestination } from "@/lib/access";

describe("Account approval destinations", () => {
  it("keeps new unassigned accounts pending", () => expect(accessDestination(null)).toBe("/pending-verification"));
  it("allows approved admins into the dashboard", () => expect(accessDestination("admin")).toBe("/dashboard"));
  it("allows superadmins into the dashboard", () => expect(accessDestination("superadmin")).toBe("/dashboard"));
});