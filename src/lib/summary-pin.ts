import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const verifySummaryPinServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ pin: z.string().trim().min(1).max(128).regex(/^\d+$/) }))
  .handler(async ({ data }): Promise<boolean> => {
    // Deployment secrets are available at request time, not in local files on the hosted app.
    const expected = process.env["SUMMARY_PIN"]?.trim();
    if (!expected) throw new Error("The dashboard password is not configured. Please contact your administrator.");

    const { timingSafeEqual } = await import("node:crypto");
    const a = Buffer.from(data.pin, "utf8");
    const b = Buffer.from(expected, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  });

/** Verifies the dashboard summary PIN on the backend without storing or exposing it in client code. */
export async function verifySummaryPin(pin: string): Promise<boolean> {
  return verifySummaryPinServer({ data: { pin } });
}
