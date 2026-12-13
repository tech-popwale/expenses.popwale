import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const captured = vi.hoisted(() => ({
  requireSignedInUser: vi.fn<() => Promise<string>>(),
  schema: undefined as z.ZodType<{ pin: string }> | undefined,
}));

vi.mock("@/lib/summary-pin.server", () => ({ requireSignedInUser: captured.requireSignedInUser }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    inputValidator: (schema: z.ZodType<{ pin: string }>) => {
      captured.schema = schema;
      return {
        handler:
          (handler: (args: { data: { pin: string } }) => Promise<string>) =>
          (args: { data: { pin: string } }) =>
            handler({ data: schema.parse(args.data) }),
      };
    },
  }),
}));

import { verifySummaryPin } from "@/lib/summary-pin";

describe("Hosted dashboard password verification", () => {
  beforeEach(() => {
    captured.requireSignedInUser.mockReset();
    captured.requireSignedInUser.mockResolvedValue("user-1");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("verifies the deployment secret without depending on a local file or hostname", async () => {
    vi.stubEnv("SUMMARY_PIN", "482716");
    expect(await verifySummaryPin("482716")).toBe(true);
  });

  it("rejects a wrong password of the same length", async () => {
    vi.stubEnv("SUMMARY_PIN", "482716");
    expect(await verifySummaryPin("482717")).toBe(false);
  });

  it("rejects a different length without throwing a comparison error", async () => {
    vi.stubEnv("SUMMARY_PIN", "482716");
    expect(await verifySummaryPin("4827")).toBe(false);
  });

  it("fails closed when the deployment secret is missing", async () => {
    vi.stubEnv("SUMMARY_PIN", "");
    await expect(verifySummaryPin("482716")).rejects.toThrow("not configured");
  });

  it("rejects nonnumeric input before checking the secret", async () => {
    vi.stubEnv("SUMMARY_PIN", "482716");
    expect(captured.schema?.safeParse({ pin: "letters" }).success).toBe(false);
  });

  it("refuses callers who are not signed in, even with the right password", async () => {
    vi.stubEnv("SUMMARY_PIN", "482716");
    captured.requireSignedInUser.mockRejectedValue(new Error("Unauthorized"));
    await expect(verifySummaryPin("482716")).rejects.toThrow("Unauthorized");
  });

  it("works when the host defines no runtime account settings", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("SUMMARY_PIN", "482716");
    expect(await verifySummaryPin("482716")).toBe(true);
  });
});
