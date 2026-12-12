import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const captured = vi.hoisted(() => ({
  middleware: vi.fn(),
  schema: undefined as z.ZodType<{ pin: string }> | undefined,
  handler: undefined as ((args: { data: { pin: string } }) => Promise<boolean>) | undefined,
}));

vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: "authenticated-session" }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    middleware: (middlewares: unknown[]) => {
      captured.middleware(middlewares);
      return {
        inputValidator: (schema: z.ZodType<{ pin: string }>) => {
          captured.schema = schema;
          return {
            handler: (handler: (args: { data: { pin: string } }) => Promise<boolean>) => {
              captured.handler = handler;
              return (args: { data: { pin: string } }) => handler({ data: schema.parse(args.data) });
            },
          };
        },
      };
    },
  }),
}));

import { verifySummaryPin } from "@/lib/summary-pin";

describe("Hosted dashboard password verification", () => {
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

  it("registers session verification on the password endpoint", () => {
    expect(captured.middleware).toHaveBeenCalledWith(["authenticated-session"]);
  });
});