import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import logo from "@/assets/popwale-logo.webp.asset.json";
import { GoogleMark } from "@/components/app/GoogleMark";
import { signInWithGoogle } from "@/lib/google-sign-in";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in · Popwale Projects" },
      { name: "description", content: "Sign in to manage your projects and expenses." },
      { property: "og:title", content: "Sign in · Popwale Projects" },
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
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    let active = true;
    // OAuth returns to this public page; navigate only after Auth validates the session.
    void supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) void navigate({ to: "/dashboard", replace: true });
    });
    return () => { active = false; };
  }, [navigate]);

  async function googleSignIn() {
    setGoogleBusy(true);
    try {
      await signInWithGoogle(window.location.origin);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in could not start. Please try again.");
    } finally {
      setGoogleBusy(false);
    }
  }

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
      <div className="w-full max-w-sm text-center">
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          <img src={logo.url} alt="Popwale" width={1160} height={509} className="mx-auto mb-7 h-auto w-40 object-contain" />
          <h1 className="text-xl">{title}</h1>
          <p className="mt-1 text-sm font-light text-muted-foreground">
            {mode === "signin" && "Welcome back. Enter your details to continue."}
            {mode === "forgot" && "We'll email you a link to set a new password."}
          </p>
          {notice ? (
            <p className="mt-6 rounded-3xl bg-accent px-5 py-4 text-sm">{notice}</p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label htmlFor="full-name" className="justify-center">Full name</Label>
                  <Input id="full-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className="h-11 text-center" />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="justify-center">Email</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="h-11 text-center" />
              </div>
              {mode !== "forgot" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-center">
                    <Label htmlFor="password">Password</Label>
                  </div>
                  <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} className="h-11 text-center" />
                  {mode === "signin" && <Button type="button" variant="link" size="sm" onClick={() => setMode("forgot")} className="h-auto py-1 text-xs font-light">Forgot password?</Button>}
                </div>
              )}
              <Button type="submit" disabled={busy || googleBusy} className="h-11 w-full cursor-pointer shadow-none">
                {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
              </Button>
            </form>
          )}
          {mode !== "forgot" && (
            <div className="mt-5">
              <div className="mb-5 flex items-center gap-3 text-xs font-light text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
              <Button type="button" variant="outline" onClick={googleSignIn} disabled={busy || googleBusy} className="google-sign-in h-11 w-full gap-2.5 px-3 shadow-none [&_svg]:size-[18px]">
                <GoogleMark />{googleBusy ? "Connecting…" : "Sign in with Google"}
              </Button>
            </div>
          )}
        </div>
        <p className="mt-6 text-center text-sm font-light">
          {mode === "signin" ? (
            <>No account? <Button variant="link" className="h-auto cursor-pointer p-0" onClick={() => { setMode("signup"); setNotice(null); }}>Create one</Button></>
          ) : (
            <>Already have an account? <Button variant="link" className="h-auto cursor-pointer p-0" onClick={() => { setMode("signin"); setNotice(null); }}>Sign in</Button></>
          )}
        </p>
      </div>
    </div>
  );
}
