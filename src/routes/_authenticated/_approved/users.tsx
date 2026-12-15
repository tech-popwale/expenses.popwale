import { useLanguage, Text } from "@/lib/language";
import { createFileRoute, redirect, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { useFullscreenLoader } from "@/components/app/FullscreenLoader";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { usersQuery, assignRole, USERS_PER_PAGE, type ManagedUser } from "@/lib/user-management";
import { broadcastRoleChange } from "@/lib/role-realtime";
import type { AppRole } from "@/lib/access";
import { DeleteUserDialog } from "@/components/app/DeleteUserDialog";

export const Route = createFileRoute("/_authenticated/_approved/users")({
  validateSearch: (s: Record<string, unknown>): { q?: string; page?: number } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"].slice(0, 120) } : {}),
    ...(Number.isSafeInteger(Number(s["page"])) && Number(s["page"]) > 1 ? { page: Number(s["page"]) } : {}),
  }),
  loaderDeps: ({ search }) => ({ page: search.page ?? 1, q: search.q ?? "" }),
  beforeLoad: ({ context }) => { if (context.role !== "superadmin") throw redirect({ to: "/dashboard", replace: true }); },
  loader: async ({ context, deps }) => {
    const result = await context.queryClient.fetchQuery(usersQuery(context.user.id, deps.page, deps.q));
    const lastPage = Math.max(1, Math.ceil(result.count / USERS_PER_PAGE));
    if (deps.page > lastPage) throw redirect({ to: "/users", search: { q: deps.q, page: lastPage }, replace: true });
  },
  head: () => ({ meta: [
    { title: "Users & Roles · Popwale" },
    { name: "description", content: "Review Popwale accounts and manage approved access." },
    { property: "og:title", content: "Users & Roles · Popwale" },
    { property: "og:description", content: "Review Popwale accounts and manage approved access." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  pendingMs: 300,
  pendingComponent: () => <p role="status" className="py-10 text-center text-muted-foreground"><Text>Loading users…</Text></p>,
  errorComponent: UsersError,
  notFoundComponent: () => <p className="py-10 text-center"><Text>Users page not found.</Text></p>,
  component: UsersPage,
});

function UsersError() {
  const { t, language, locale, errorText } = useLanguage();
  const router = useRouter();
  return <div role="alert" className="space-y-4 py-10 text-center"><p>{t("Could not load users. Please try again.")}</p><Button onClick={() => void router.invalidate()}>{t("Try again")}</Button></div>;
}

function UsersPage() {
  const { t } = useLanguage();
  const { triggerForRoute } = useFullscreenLoader();
  const { user: viewer } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const page = search.page ?? 1;
  const { data, isFetching } = useSuspenseQuery(usersQuery(viewer.id, page, search.q ?? ""));
  const pageCount = Math.max(1, Math.ceil(data.count / USERS_PER_PAGE));
  return <div className="space-y-6">
    <Button asChild variant="link" className="h-auto p-0 text-muted-foreground"><Link to="/dashboard" onClick={() => triggerForRoute("/dashboard")}><ArrowLeft className="size-4" />{t("Dashboard")}</Link></Button>
    <div className="flex items-center justify-between gap-4"><h1 className="text-2xl sm:text-3xl">{t("Users & Roles")}</h1><Button variant="outline" size="icon" className="size-11 bg-card shadow-none" aria-label={t("Refresh users")} title={t("Refresh users")} disabled={isFetching} onClick={() => void router.invalidate()}><RefreshCw className={isFetching ? "size-4 animate-spin" : "size-4"} /></Button></div>
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-light text-muted-foreground">{data.count} {t("accounts")}</p><Input value={search.q ?? ""} placeholder={t("Search name or email")} aria-label={t("Search name or email")} className="h-11 sm:w-72" maxLength={120} onChange={(e) => { const q = e.target.value; void navigate({ search: q ? { q } : {}, replace: true }); }} /></div>
    {data.users.length ? <ul className="space-y-3">{data.users.map((user) => <UserRow key={`${user.id}-${user.role}`} user={user} viewerId={viewer.id} />)}</ul> : <p className="py-10 text-center text-sm text-muted-foreground">{t("No accounts match your search.")}</p>}
    <nav aria-label={t("User pagination")} className="flex items-center justify-between gap-3 border-t border-border pt-4"><p className="text-sm font-light text-muted-foreground">{t("Page {page} of {count}", { page, count: pageCount })}</p><div className="flex gap-2"><Button variant="outline" size="icon" className="size-11 bg-card shadow-none" aria-label={t("Previous users page")} disabled={page === 1 || isFetching} onClick={() => void navigate({ search: { ...search, page: page - 1 } })}><ChevronLeft className="size-4" /></Button><Button variant="outline" size="icon" className="size-11 bg-card shadow-none" aria-label={t("Next users page")} disabled={page >= pageCount || isFetching} onClick={() => void navigate({ search: { ...search, page: page + 1 } })}><ChevronRight className="size-4" /></Button></div></nav>
  </div>;
}

function UserRow({ user, viewerId }: { user: ManagedUser; viewerId: string }) {
  const { t, language, locale, errorText } = useLanguage();
  const qc = useQueryClient();
  const router = useRouter();
  const [chosen, setChosen] = useState<AppRole | "pending">(user.role ?? "admin");
  const [open, setOpen] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  useEffect(() => {
    setChosen(user.role ?? "admin");
  }, [user.role]);
  const own = user.id === viewerId;
  const mutation = useMutation({
    mutationFn: () => assignRole(user, chosen === "pending" ? null : chosen),
    onSuccess: async () => {
      const nextRole: AppRole | null = chosen === "pending" ? null : chosen;
      setOpen(false);
      qc.setQueriesData<{ users: ManagedUser[]; count: number }>({ queryKey: ["users"] }, (prev) =>
        prev
          ? {
              ...prev,
              users: prev.users.map((item) => (item.id === user.id ? { ...item, role: nextRole } : item)),
            }
          : prev,
      );
      toast.success(chosen === "pending" ? t("Access revoked") : t("Account approved as {role}", { role: t(chosen === "superadmin" ? "Superadmin" : "Admin") }));
      await broadcastRoleChange(user.id);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["users"] }),
        qc.invalidateQueries({ queryKey: ["access", user.id] }),
        router.invalidate(),
      ]);
    },
    onError: async (error) => { toast.error(errorText(error.message)); await qc.invalidateQueries({ queryKey: ["users"] }); },
  });
  const label = user.role === "superadmin" ? t("Superadmin") : user.role === "admin" ? t("Admin") : t("Pending Verification");
  return <li className="rounded-3xl border border-border bg-card p-4 sm:p-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="break-words">{user.full_name || t("Unnamed account")}</h2><span className="rounded-full bg-accent px-3 py-1 text-xs">{label}{own ? t(" · You") : ""}</span></div><p className="mt-1 break-all text-sm font-light text-muted-foreground">{user.email || t("No email available")}</p><p className="mt-2 text-xs font-light text-muted-foreground">{t("Joined")} {new Date(user.created_at).toLocaleDateString(locale, { dateStyle: "medium" })}</p></div>
      {!own && <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:w-80"><Select value={chosen} onValueChange={(v) => { if (v === "admin" || v === "superadmin" || v === "pending") setChosen(v); }} disabled={mutation.isPending || deletePending}><SelectTrigger aria-label={t("Role for {email}", { email: user.email || t("Unnamed account") })} className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="admin">{t("Admin")}</SelectItem><SelectItem value="superadmin">{t("Superadmin")}</SelectItem><SelectItem value="pending">{t("Pending")}</SelectItem></SelectContent></Select>
      <AlertDialog open={open} onOpenChange={(value) => { if (!mutation.isPending) setOpen(value); }}><AlertDialogTrigger asChild><Button className="h-11 w-28" disabled={mutation.isPending || deletePending || chosen === (user.role ?? "pending")}>{mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}{mutation.isPending ? t("Saving…") : user.role ? t("Update") : t("Approve")}</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{chosen === "pending" ? t("Revoke access?") : t("Assign {role} role?", { role: t(chosen === "superadmin" ? "Superadmin" : "Admin") })}</AlertDialogTitle><AlertDialogDescription className="break-all">{user.email}. {chosen === "superadmin" ? t("This account will be able to manage all users and roles.") : chosen === "pending" ? t("This account will no longer have access to projects.") : t("This account will be able to use the application and manage its own projects.")}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>{t("Cancel")}</AlertDialogCancel><AlertDialogAction disabled={mutation.isPending} onClick={(event) => { event.preventDefault(); if (!mutation.isPending) mutation.mutate(); }}>{mutation.isPending && <Loader2 className="size-4 animate-spin" />}{mutation.isPending ? t("Saving…") : t("Confirm")}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog><div className="col-span-2 flex justify-end"><DeleteUserDialog user={user} disabled={mutation.isPending} onPendingChange={setDeletePending} /></div></div>}
    </div>
  </li>;
}