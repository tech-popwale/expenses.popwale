import { useLanguage } from "@/lib/language";
import { FullscreenLoaderProvider, useFullscreenLoader } from "@/components/app/FullscreenLoader";
import { LanguageSwitcher } from "@/components/app/LanguageSwitcher";
import { createFileRoute, Link, Outlet, redirect, useLocation, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { useIsMutating, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Check, Languages, Loader2, LogOut, Plus, ShieldCheck, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { accessDestination, accessQuery } from "@/lib/access";
import { subscribeToRoleChanges } from "@/lib/role-realtime";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/Logo";
import { NavButton } from "@/components/app/NavButton";
import { UserBadge } from "@/components/app/UserBadge";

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
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  const { pathname } = useLocation();
  const { isLoading, pendingPathname } = useRouterState({
    select: (s) => ({ isLoading: s.isLoading, pendingPathname: s.location.pathname }),
  });
  const { data: role } = useQuery({
    ...accessQuery(user.id),
    enabled: !!user.id,
    refetchInterval: () => (typeof navigator !== "undefined" && !navigator.onLine ? false : 1000),
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });
  const [signingOut, setSigningOut] = useState(false);
  const [switchingLang, setSwitchingLang] = useState(false);
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const prevRoleRef = useRef<typeof role>(role);

  useEffect(() => {
    if (prevRoleRef.current === role) return;
    prevRoleRef.current = role;
    void router.invalidate();
    if (pathnameRef.current === "/pending-verification" && role) {
      void navigate({ to: accessDestination(role), replace: true });
    } else if (pathnameRef.current !== "/pending-verification" && role === null) {
      void navigate({ to: "/pending-verification", replace: true });
    }
  }, [role, router, navigate]);

  useEffect(() => {
    return subscribeToRoleChanges(async (changedUserId) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      if (changedUserId && changedUserId !== user.id) return;
      try {
        const nextRole = await queryClient.fetchQuery(accessQuery(user.id));
        await router.invalidate();
        if (pathnameRef.current === "/pending-verification" && nextRole) {
          void navigate({ to: accessDestination(nextRole), replace: true });
        } else if (pathnameRef.current !== "/pending-verification" && nextRole === null) {
          void navigate({ to: "/pending-verification", replace: true });
        }
      } catch {
        // Keep current view if a transient network error occurs during realtime refresh.
      }
    });
  }, [user.id, queryClient, router, navigate]);

  useEffect(() => {
    if (!switchingLang) return undefined;
    const id = window.setTimeout(() => setSwitchingLang(false), 220);
    return () => window.clearTimeout(id);
  }, [switchingLang]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      void navigate({ to: "/auth", replace: true });
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <FullscreenLoaderProvider
      isRouting={isLoading}
      pendingPathname={pendingPathname}
      currentPathname={pathname}
    >
      <AuthenticatedShell
        pathname={pathname}
        isLoading={isLoading}
        pendingPathname={pendingPathname}
        role={role}
        user={user}
        signingOut={signingOut}
        switchingLang={switchingLang}
        setSwitchingLang={setSwitchingLang}
        signOut={signOut}
      />
    </FullscreenLoaderProvider>
  );
}

function AuthenticatedShell({
  pathname,
  isLoading,
  pendingPathname,
  role,
  user,
  signingOut,
  switchingLang,
  setSwitchingLang,
  signOut,
}: {
  pathname: string;
  isLoading: boolean;
  pendingPathname: string;
  role: string | null | undefined;
  user: ReturnType<typeof Route.useRouteContext>["user"];
  signingOut: boolean;
  switchingLang: boolean;
  setSwitchingLang: (v: boolean) => void;
  signOut: () => void;
}) {
  const { t, language, setLanguage } = useLanguage();
  const { triggerForRoute } = useFullscreenLoader();
  const isSavingProject = useIsMutating({ mutationKey: ["save-project"] }) > 0;
  const activePath = isLoading ? pendingPathname : pathname;
  const isEditProject = /^\/projects\/[^/]+\/edit$/.test(pathname);
  const onUsers = activePath === "/users";
  const onCreate = activePath === "/projects/new";
  const highlightCreate = onCreate || !onUsers;
  const loadingUsers = isLoading && pendingPathname === "/users";
  const loadingCreate = isLoading && pendingPathname === "/projects/new";
  const loadingDashboard = isLoading && pendingPathname === "/dashboard";

  return (
    <div className="min-h-screen bg-background">
      <header className="px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full border border-border bg-card py-1.5 pl-2 pr-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-3 sm:pl-1.5 sm:pr-2">
          <div className="flex min-w-0 items-center justify-start gap-3">
            <Link
              to="/dashboard"
              aria-label={t("Popwale dashboard")}
              onClick={() => triggerForRoute("/dashboard")}
              className="inline-flex shrink-0 items-center sm:ml-2"
            >
              <Logo className="h-9 w-auto object-contain sm:h-11" />
            </Link>
            <UserBadge user={user} />
          </div>
          <UserBadge user={user} mobile />
          <div className="hidden shrink-0 items-center gap-2 sm:flex sm:gap-2.5">
            {role === "superadmin" && (
              <NavButton
                to="/users"
                icon={<ShieldCheck className="size-4" />}
                variant="outline"
                className="h-10 bg-card px-3.5 shadow-none"
              >
                {t("Users & Roles")}
              </NavButton>
            )}
            <LanguageSwitcher />
            <Button variant="ghost" size="sm" onClick={signOut} disabled={signingOut} aria-label={t("Sign out")} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
              {signingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
              <span className="hidden sm:inline">{signingOut ? t("Signing out…") : t("Sign out")}</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-3 pb-24 pt-6 sm:px-6 sm:py-8">
        <div key={pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>

      <nav
        aria-label={isEditProject ? t("Edit Project") : t("Dashboard")}
        className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border bg-card/95 p-1.5 shadow-lg backdrop-blur-md transition-all duration-300 ease-out sm:hidden"
      >
        {isEditProject ? (
          <>
            <Link
              to="/dashboard"
              aria-label={t("Back to dashboard")}
              aria-disabled={isSavingProject || loadingDashboard || undefined}
              title={t("Back to dashboard")}
              onClick={(e) => {
                if (isSavingProject || loadingDashboard) {
                  e.preventDefault();
                  return;
                }
                triggerForRoute("/dashboard");
              }}
              className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground transition-all duration-300 ease-out hover:bg-accent/80 active:scale-95 ${isSavingProject || loadingDashboard ? "pointer-events-none opacity-70" : ""}`}
            >
              {loadingDashboard ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
            </Link>
            <button
              type="submit"
              form="project-form"
              disabled={isSavingProject}
              className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-all duration-300 ease-out active:scale-95 disabled:pointer-events-none disabled:opacity-80"
            >
              {isSavingProject ? <Loader2 className="size-4 shrink-0 animate-spin" /> : <Check className="size-4 shrink-0" />}
              <span>{isSavingProject ? t("Saving…") : t("Save project")}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={switchingLang}
              onClick={() => {
                if (switchingLang) return;
                setSwitchingLang(true);
                setLanguage(language === "en" ? "gu" : "en");
              }}
              aria-label={language === "en" ? "Switch to Gujarati" : "Switch to English"}
              title={language === "en" ? "ગુજરાતી પસંદ કરો" : "Choose English"}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-blue-600 transition-all duration-300 ease-out hover:bg-blue-500/25 active:scale-95 disabled:pointer-events-none disabled:opacity-70 dark:text-blue-400"
            >
              {switchingLang ? <Loader2 className="size-4 animate-spin" /> : <Languages className="size-4" />}
            </button>

            {role === "superadmin" && (
              <Link
                to="/users"
                aria-label={t("Users & Roles")}
                aria-disabled={loadingUsers || undefined}
                title={t("Users & Roles")}
                onClick={(e) => {
                  if (loadingUsers) {
                    e.preventDefault();
                    return;
                  }
                  triggerForRoute("/users");
                }}
                className={
                  onUsers
                    ? `inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-all duration-300 ease-out active:scale-95 ${loadingUsers ? "pointer-events-none opacity-85" : ""}`
                    : `inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground transition-all duration-300 ease-out hover:bg-accent/80 active:scale-95 ${loadingUsers ? "pointer-events-none opacity-85" : ""}`
                }
              >
                {loadingUsers ? <Loader2 className="size-4 shrink-0 animate-spin" /> : <ShieldCheck className="size-4 shrink-0" />}
                {onUsers && <span>{t("Users & Roles")}</span>}
              </Link>
            )}

            {role && (
              <Link
                to="/projects/new"
                aria-label={t("Create Project")}
                aria-disabled={loadingCreate || undefined}
                title={t("Create Project")}
                onClick={(e) => {
                  if (loadingCreate) {
                    e.preventDefault();
                    return;
                  }
                  triggerForRoute("/projects/new");
                }}
                className={
                  highlightCreate
                    ? `inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-all duration-300 ease-out active:scale-95 ${loadingCreate ? "pointer-events-none opacity-85" : ""}`
                    : `inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground transition-all duration-300 ease-out hover:bg-accent/80 active:scale-95 ${loadingCreate ? "pointer-events-none opacity-85" : ""}`
                }
              >
                {loadingCreate ? <Loader2 className="size-4 shrink-0 animate-spin" /> : <Plus className="size-4 shrink-0" />}
                {highlightCreate && <span>{t("Create Project")}</span>}
              </Link>
            )}

            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              aria-label={t("Sign out")}
              title={t("Sign out")}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive transition-all duration-300 ease-out hover:bg-destructive/25 active:scale-95 disabled:pointer-events-none disabled:opacity-70"
            >
              {signingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
            </button>
          </>
        )}
      </nav>
    </div>
  );
}
