import { useLanguage } from "@/lib/language";
import { LanguageSwitcher } from "@/components/app/LanguageSwitcher";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/app/Logo";
import { GoogleMark } from "@/components/app/GoogleMark";
import { signInWithGoogle } from "@/lib/google-sign-in";
import { signInDestination } from "@/lib/access";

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
  const { t, language, locale, errorText } = useLanguage();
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
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const oauthError = params.get("error_description") ?? hashParams.get("error_description");
    if (oauthError) {
      toast.error(errorText(oauthError));
    }

    // OAuth returns to this public page; navigate only after Auth validates the session.
    const checkSession = () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      void supabase.auth.getUser().then(async ({ data }) => {
        if (!data.user) return;
        const to = await signInDestination(data.user.id);
        if (active) void navigate({ to, replace: true });
      }).catch(() => { if (active) toast.error(t("Could not check your access. Please try signing in again.")); });
    };
    checkSession();
    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        void signInDestination(session.user.id)
          .then((to) => { if (active) void navigate({ to, replace: true }); })
          .catch(() => { if (active) toast.error(t("Could not check your access. Please try signing in again.")); });
      }
    });
    window.addEventListener("online", checkSession);
    return () => {
      active = false;
      authSub.subscription.unsubscribe();
      window.removeEventListener("online", checkSession);
    };
  }, [navigate, t, errorText]);

  async function googleSignIn() {
    if (busy || googleBusy) return;
    setGoogleBusy(true);
    try {
      await signInWithGoogle(window.location.origin);
    } catch (err) {
      toast.error(err instanceof Error ? errorText(err.message) : t("Google sign-in could not start. Please try again."));
    } finally {
      setGoogleBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || googleBusy) return;
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (!data.user) throw new Error(t("Could not validate your account. Please try again."));
        const to = await signInDestination(data.user.id);
        void navigate({ to, replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { full_name: fullName.trim() } },
        });
        if (error) throw error;
        if (data.session && data.user) {
          const to = await signInDestination(data.user.id);
          void navigate({ to, replace: true });
        }
        else setNotice(t("Check your email and click the confirmation link to finish signing up."));
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice(t("If an account exists for that email, a reset link is on its way."));
      }
    } catch (err) {
      toast.error(err instanceof Error ? errorText(err.message) : t("Something went wrong"));
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "signin" ? t("Sign in") : mode === "signup" ? t("Create account") : t("Reset password");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto flex max-w-6xl justify-end">
          <LanguageSwitcher />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm text-center">
        <div className="rounded-3xl border border-border bg-white p-6 text-foreground sm:p-8">
          <Logo wrapperClassName="mx-auto mb-7" className="h-auto w-40 object-contain" />
          <h1 className="text-xl">{title}</h1>
          <p className="mt-1 text-sm font-light text-muted-foreground">
            {mode === "forgot" && t("We'll email you a link to set a new password.")}
          </p>
          {notice ? (
            <p className="mt-6 rounded-3xl bg-accent px-5 py-4 text-sm">{notice}</p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Input id="full-name" aria-label={t("Full name")} placeholder={t("Full name")} required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className="h-11 text-center placeholder:text-muted-foreground/70" />
                </div>
              )}
              <div className="space-y-1.5">
                <Input id="email" aria-label={t("Email")} placeholder={t("Email")} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="h-11 text-center placeholder:text-muted-foreground/70" />
              </div>
              {mode !== "forgot" && (
                <div className="space-y-1.5">
                  <Input id="password" aria-label={t("Password")} placeholder={t("Password")} type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} className="h-11 text-center placeholder:text-muted-foreground/70" />
                  {mode === "signin" && <Button type="button" variant="link" size="sm" onClick={() => setMode("forgot")} className="h-auto py-1 text-xs font-light">{t("Forgot password?")}</Button>}
                </div>
              )}
              <Button type="submit" disabled={busy || googleBusy} className="h-11 w-full cursor-pointer shadow-none">
                {busy && <Loader2 className="size-4 animate-spin" />}
                {busy ? t("Please wait…") : mode === "signin" ? t("Sign in") : mode === "signup" ? t("Create account") : t("Send reset link")}
              </Button>
            </form>
          )}
          {mode !== "forgot" && (
            <div className="mt-5">
              <div className="mb-5 flex items-center gap-3 text-xs font-light text-muted-foreground"><span className="h-px flex-1 bg-border" />{t("or")}<span className="h-px flex-1 bg-border" /></div>
              <Button type="button" variant="outline" onClick={googleSignIn} disabled={busy || googleBusy} className="google-sign-in h-11 w-full gap-2.5 px-3 shadow-none [&_svg]:size-[18px]">
                {googleBusy ? <Loader2 className="size-4 animate-spin" /> : <GoogleMark />}{googleBusy ? t("Connecting…") : t("Sign in with Google")}
              </Button>
            </div>
          )}
        </div>
        <p className="mt-6 text-center text-sm font-light">
          {mode === "signin" ? (
            <>{t("No account?")} <Button variant="link" className="h-auto cursor-pointer p-0" onClick={() => { setMode("signup"); setNotice(null); }}>{t("Create one")}</Button></>
          ) : (
            <>{t("Already have an account?")} <Button variant="link" className="h-auto cursor-pointer p-0" onClick={() => { setMode("signin"); setNotice(null); }}>{t("Sign in")}</Button></>
          )}
        </p>
      </div>
      </main>
    </div>
  );
}
