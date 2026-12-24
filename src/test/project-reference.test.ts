import { describe, expect, it } from "vitest";
import { REFERENCES, parseReference, serializeReference, referenceLabel } from "@/lib/project-reference";

describe("project reference", () => {
  it("offers the six requested options and saves each named reference", () => {
    expect(REFERENCES).toEqual(["Meta", "Insta", "BNI", "Google", "Interior", "Other"]);
    for (const value of REFERENCES.filter(value => value !== "Other")) {
      expect(serializeReference(value, "unused remarks")).toBe(value);
      expect(parseReference(value)).toEqual({ reference: value, remarks: "" });
    }
  });
  it("requires nonblank remarks for Other and restores them on edit", () => {
    expect(() => serializeReference("Other", "  ")).toThrow("Enter remarks for Other reference");
    const saved = serializeReference("Other", "  Client recommendation  ");
    expect(saved).toBe("Other: Client recommendation");
    expect(parseReference(saved)).toEqual({ reference: "Other", remarks: "Client recommendation" });
  });
  it("keeps Reference optional", () => {
    expect(serializeReference("", "")).toBeNull();
    expect(parseReference(null)).toEqual({ reference: "", remarks: "" });
  });
  it("preserves previous free-text Source values as Other remarks", () => {
    expect(parseReference("Old referral")).toEqual({ reference: "Other", remarks: "Old referral" });
    expect(parseReference("meta").reference).toBe("Meta");
    expect(referenceLabel("Old referral", value => value)).toBe("Other: Old referral");
  });
});