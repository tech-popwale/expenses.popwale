import { beforeEach, describe, expect, it, vi } from "vitest";
const { oauth } = vi.hoisted(() => ({ oauth: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signInWithOAuth: oauth } } }));
import { signInWithGoogle } from "@/lib/google-sign-in";

describe("Google sign-in", () => {
  beforeEach(() => oauth.mockReset());
  it("uses Google alongside email auth and returns to the same-origin public auth page", async () => {
    oauth.mockResolvedValue({ error: null });
    await signInWithGoogle("https://id-preview--26bd93c8-6b86-4980-ab79-c6f72e998083.lovable.app");
    expect(oauth).toHaveBeenCalledWith({ provider: "google", options: { redirectTo: "https://id-preview--26bd93c8-6b86-4980-ab79-c6f72e998083.lovable.app/auth" } });
  });
  it("surfaces provider failures rather than claiming a successful sign-in", async () => {
    oauth.mockResolvedValue({ error: new Error("Google provider is not enabled") });
    await expect(signInWithGoogle("http://localhost:8080")).rejects.toThrow("Google provider is not enabled");
  });
});