import { useLanguage } from "@/lib/language";
import { LanguageSwitcher } from "@/components/app/LanguageSwitcher";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set new password" },
      { name: "description", content: "Choose a new password for your account." },
      { property: "og:title", content: "Set new password" },
      { property: "og:description", content: "Choose a new password for your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { t, language, locale, errorText } = useLanguage();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return void toast.error(errorText(error.message));
    toast.success(t("Password updated"));
    void navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto flex max-w-6xl justify-end">
          <LanguageSwitcher />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-border bg-card p-6 sm:p-8">
        <h1 className="text-xl">{t("Set a new password")}</h1>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">{t("New password")}</Label>
          <Input id="new-password" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="h-11" />
        </div>
        <Button type="submit" disabled={busy} className="h-11 w-full">
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? t("Saving…") : t("Update password")}
        </Button>
      </form>
      </main>
    </div>
  );
}
