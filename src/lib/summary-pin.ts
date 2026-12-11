import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

async function readServerPin(): Promise<string | null> {
  const fromEnv = process.env["SUMMARY_PIN"]?.trim();
  if (fromEnv) return fromEnv;
  try {
    const { readFileSync, existsSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const envLocal = resolve(process.cwd(), ".env.local");
    if (!existsSync(envLocal)) return null;
    const match = readFileSync(envLocal, "utf8").match(/^SUMMARY_PIN=(.+)$/m);
    return match?.[1]?.trim().replace(/^["']|["']$/g, "") ?? null;
  } catch {
    return null;
  }
}

const verifySummaryPinServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ pin: z.string() }))
  .handler(async ({ data }): Promise<{ configured: boolean; ok: boolean }> => {
    const expected = await readServerPin();
    if (!expected) return { configured: false, ok: false };

    const { timingSafeEqual } = await import("node:crypto");
    const a = Buffer.from(data.pin.trim(), "utf8");
    const b = Buffer.from(expected, "utf8");
    const ok = a.length === b.length && timingSafeEqual(a, b);
    return { configured: true, ok };
  });

/** Verifies the dashboard summary PIN on the backend without storing or exposing it in client code. */
export async function verifySummaryPin(pin: string): Promise<boolean> {
  const serverResult = await verifySummaryPinServer({ data: { pin } });
  if (serverResult.configured) return serverResult.ok;

  const { data, error } = await supabase.rpc("verify_summary_pin" as never, { _pin: pin } as never);
  if (error) throw error;
  return Boolean(data);
}
