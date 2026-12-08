import { describe, expect, it } from "vitest";
import { normalizePhoneNumber, phoneNumberSchema } from "@/lib/project-validation";

describe("10-digit phone numbers", () => {
  it("accepts exactly 10 digits", () => {
    expect(phoneNumberSchema.safeParse("9876543210").success).toBe(true);
    expect(phoneNumberSchema.safeParse("987654321").success).toBe(false);
    expect(phoneNumberSchema.safeParse("98765432101").success).toBe(false);
    expect(phoneNumberSchema.safeParse("98765abc10").success).toBe(false);
  });
  it("limits entry to digits and a maximum of 10", () => {
    expect(normalizePhoneNumber("98765abc4321099")).toBe("9876543210");
  });
});