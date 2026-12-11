import { useLanguage } from "@/lib/language";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import logo from "@/assets/popwale-logo.webp.asset.json";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: Layout,
});

function Layout() {
  const { t, language, locale, errorText } = useLanguage();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const name = (user.user_metadata["full_name"] as string | undefined) ?? user.email;

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-2">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/dashboard" aria-label={t("Popwale dashboard")} className="ml-3 inline-flex shrink-0 items-center">
              <img src={logo.url} alt="Popwale" width={1160} height={509} className="h-10 w-auto object-contain sm:h-11" />
            </Link>
            <Button asChild variant="ghost" size="icon" className="hidden sm:inline-flex"><Link to="/dashboard" aria-label={t("Dashboard")}><LayoutGrid className="size-4" /></Link></Button>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden max-w-48 truncate text-sm font-light text-muted-foreground sm:inline">{name}</span>
            <Button variant="ghost" size="sm" onClick={signOut} aria-label={t("Sign out")}>
              <LogOut className="size-4" />
              <span className="hidden sm:inline">{t("Sign out")}</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
