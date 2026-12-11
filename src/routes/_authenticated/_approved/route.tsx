import { useLanguage, Text } from "@/lib/language";
import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccessError } from "@/components/app/AccessError";
import { accessQuery } from "@/lib/access";

export const Route = createFileRoute("/_authenticated/_approved")({
  beforeLoad: async ({ context }) => {
    const role = await context.queryClient.fetchQuery(accessQuery(context.user.id));
    if (!role) {
      context.queryClient.removeQueries({ queryKey: ["projects"] });
      throw redirect({ to: "/pending-verification", replace: true });
    }
    return { role };
  },
  pendingMs: 300,
  pendingComponent: () => <p role="status" className="py-10 text-center text-sm text-muted-foreground"><Text>Checking access…</Text></p>,
  errorComponent: AccessError,
  component: ApprovedLayout,
});

function ApprovedLayout() {
  const { t, language, locale, errorText } = useLanguage();
  const { role } = Route.useRouteContext();
  return <>
    {role === "superadmin" && <nav aria-label={t("Administration")} className="mb-6 flex justify-end">
      <Button asChild variant="outline" className="h-11 bg-card shadow-none"><Link to="/users"><ShieldCheck className="size-4" />{t("Users & Roles")}</Link></Button>
    </nav>}
    <Outlet />
  </>;
}