import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Project Ledger" },
      { name: "description", content: "Sign in to manage your projects and expenses." },
      { property: "og:title", content: "Sign in — Project Ledger" },
      { property: "og:description", content: "Sign in to manage your projects and expenses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        void navigate({ to: "/dashboard", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { full_name: fullName.trim() } },
        });
        if (error) throw error;
        if (data.session) void navigate({ to: "/dashboard", replace: true });
        else setNotice("Check your email and click the confirmation link to finish signing up.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("If an account exists for that email, a reset link is on its way.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Reset password";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <p className="mb-8 text-center text-2xl tracking-tight">
          Project <span className="font-light text-primary">Ledger</span>
        </p>
        <div className="rounded-lg border border-border bg-card p-6 sm:p-8">
          <h1 className="text-xl">{title}</h1>
          <p className="mt-1 text-sm font-light text-muted-foreground">
            {mode === "signin" && "Welcome back. Enter your details to continue."}
            {mode === "signup" && "Track projects, expenses and profit."}
            {mode === "forgot" && "We'll email you a link to set a new password."}
          </p>
          {notice ? (
            <p className="mt-6 rounded-md bg-accent p-3 text-sm">{notice}</p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label htmlFor="full-name">Full name</Label>
                  <Input id="full-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className="h-11" />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="h-11" />
              </div>
              {mode !== "forgot" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {mode === "signin" && (
                      <button type="button" onClick={() => setMode("forgot")} className="text-xs font-light text-primary">
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} className="h-11" />
                </div>
              )}
              <Button type="submit" disabled={busy} className="h-11 w-full">
                {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
              </Button>
            </form>
          )}
        </div>
        <p className="mt-6 text-center text-sm font-light">
          {mode === "signin" ? (
            <>No account? <button className="text-primary" onClick={() => { setMode("signup"); setNotice(null); }}>Create one</button></>
          ) : (
            <>Already have an account? <button className="text-primary" onClick={() => { setMode("signin"); setNotice(null); }}>Sign in</button></>
          )}
        </p>
      </div>
    </div>
  );
}
