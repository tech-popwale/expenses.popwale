import { Text } from "@/lib/language";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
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
  return <Outlet />;
}
