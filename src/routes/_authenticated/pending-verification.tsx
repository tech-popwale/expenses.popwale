import { useLanguage } from "@/lib/language";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Clock3, Loader2, LogOut, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { accessQuery, accessDestination } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { AccessError } from "@/components/app/AccessError";
import { Logo } from "@/components/app/Logo";

export const Route = createFileRoute("/_authenticated/pending-verification")({
  head: () => ({ meta: [
    { title: "Pending Verification · Popwale" },
    { name: "description", content: "Your Popwale account is awaiting approval." },
    { property: "og:title", content: "Pending Verification · Popwale" },
    { property: "og:description", content: "Your Popwale account is awaiting approval." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  errorComponent: AccessError,
  component: PendingVerification,
});

function PendingVerification() {
  const { t, language, locale, errorText } = useLanguage();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  const { data: liveRole } = useQuery({
    ...accessQuery(user.id),
    refetchInterval: () => (typeof navigator !== "undefined" && !navigator.onLine ? false : 1000),
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (!liveRole) return;
    void router.invalidate().then(() => navigate({ to: accessDestination(liveRole), replace: true }));
  }, [liveRole, router, navigate]);

  const check = useMutation({
    mutationFn: () => queryClient.fetchQuery(accessQuery(user.id)),
    onSuccess: async (role) => {
      if (role) { await router.invalidate(); await navigate({ to: accessDestination(role), replace: true }); }
      else toast.info(t("Your account is still awaiting approval."));
    },
    onError: () => toast.error(t("Could not check approval. Please try again.")),
  });
  const leave = useMutation({
    mutationFn: async () => {
      await queryClient.cancelQueries(); queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      await navigate({ to: "/auth", replace: true });
    },
    onError: () => toast.error(t("Could not sign out. Please try again.")),
  });
  return <div className="mx-auto max-w-md py-10 text-center sm:py-16">
    <Logo wrapperClassName="mx-auto mb-8" className="h-auto w-40" />
    <Clock3 className="mx-auto mb-5 size-10 text-primary" />
    <h1 className="text-2xl">{t("Pending Verification")}</h1>
    <p className="mt-4 text-sm font-light leading-relaxed text-muted-foreground">{t("Your account is awaiting approval by a superadmin. You’ll be able to use the application once approved.")}</p>
    <p className="mt-3 break-all text-sm font-light">{user.email}</p>
    <div className="mt-8 flex flex-col gap-3">
      <Button className="h-11" onClick={() => { if (!leave.isPending && !check.isPending) leave.mutate(); }} disabled={leave.isPending || check.isPending}>{leave.isPending ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}{leave.isPending ? t("Signing out…") : t("Go to Auth Page")}</Button>
      <Button variant="outline" className="h-11 bg-card shadow-none" onClick={() => { if (!leave.isPending && !check.isPending) check.mutate(); }} disabled={leave.isPending || check.isPending}><RefreshCw className={check.isPending ? "size-4 animate-spin" : "size-4"} />{check.isPending ? t("Checking…") : t("Check approval")}</Button>
    </div>
  </div>;
}