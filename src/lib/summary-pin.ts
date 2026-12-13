import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

type PinCheck = "ok" | "wrong" | "not_configured";

/** Thrown when the deployment has no dashboard password saved, so the screen can say so plainly. */
export class SummaryPinNotConfiguredError extends Error {
  constructor() {
    super("The dashboard password is not configured on this deployment.");
    this.name = "SummaryPinNotConfiguredError";
  }
}

const verifySummaryPinServer = createServerFn({ method: "POST" })
  .inputValidator(z.object({ pin: z.string().trim().min(1).max(128).regex(/^\d+$/) }))
  .handler(async ({ data }): Promise<PinCheck> => {
    // Only signed-in users may attempt the password; the helper works on any host.
    const { requireSignedInUser } = await import("./summary-pin.server");
    await requireSignedInUser();

    // Deployment secrets are available at request time, not in local files on the hosted app.
    const expected = process.env["SUMMARY_PIN"]?.trim();
    if (!expected) {
      console.error("[summary-pin] SUMMARY_PIN is not set on this deployment.");
      return "not_configured";
    }

    const { timingSafeEqual } = await import("node:crypto");
    const a = Buffer.from(data.pin, "utf8");
    const b = Buffer.from(expected, "utf8");
    return a.length === b.length && timingSafeEqual(a, b) ? "ok" : "wrong";
  });

/** Verifies the dashboard summary PIN on the backend without storing or exposing it in client code. */
export async function verifySummaryPin(pin: string): Promise<boolean> {
  const result = await verifySummaryPinServer({ data: { pin } });
  if (result === "not_configured") throw new SummaryPinNotConfiguredError();
  return result === "ok";
}
