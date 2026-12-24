import { useLanguage, Text } from "@/lib/language";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Pencil, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Money } from "@/components/app/Money";
import { useFullscreenLoader } from "@/components/app/FullscreenLoader";
import { NavButton } from "@/components/app/NavButton";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { FinancialSummary } from "@/components/app/FinancialSummary";
import { PdfDownloadButton } from "@/components/app/PdfDownloadButton";
import { projectQuery, projectLabel, deleteProject } from "@/lib/projects";
import { CATEGORIES, PROJECT_TYPES, entryTotal } from "@/lib/calc";
import { referenceLabel } from "@/lib/project-reference";

export const Route = createFileRoute("/_authenticated/_approved/projects/$id")({
  head: () => ({ meta: [ { title: "Project Details · Popwale" }, { name: "description", content: "Project details, expenses and financial summary." }, { property: "og:title", content: "Project Details · Popwale" }, { property: "og:description", content: "Project details, expenses and financial summary." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(projectQuery(params.id));
    if (!p) throw notFound();
  },
  notFoundComponent: () => <p className="py-10 text-center font-light"><Text>Project not found.</Text> <Link to="/dashboard" className="text-primary"><Text>Back to dashboard</Text></Link></p>,
  errorComponent: () => <p className="py-10 text-center font-light"><Text>Could not load this project.</Text> <Link to="/dashboard" className="text-primary"><Text>Back to dashboard</Text></Link></p>,
  component: View,
});

function View() {
  const { t, locale } = useLanguage();
  const { triggerForRoute } = useFullscreenLoader();
  const { id } = Route.useParams();
  const { data: p } = useSuspenseQuery(projectQuery(id));
  const navigate = useNavigate();
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: () => deleteProject(id),
    onSuccess: async () => {
      qc.removeQueries({ queryKey: ["projects", id] });
      await qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success(t("Project deleted"));
      triggerForRoute("/dashboard");
      void navigate({ to: "/dashboard" });
    },
    onError: () => toast.error(t("Could not delete project")),
  });
  if (!p) return null;
  const typeLabel = PROJECT_TYPES.find((pt) => pt.key === p.project_type)?.label;
  const type = p.project_type === "other" ? p.other_project_type : typeLabel ? t(typeLabel) : undefined;
  const details: [string, string | null | undefined][] = [
    [t("Date"), new Date(p.project_timestamp).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })],
    [t("Client Name"), p.client_name],
    [t("Phone Number"), p.phone_number],
    [t("Address"), p.address],
    [t("City"), p.city],
    [t("Project Type"), type],
    [t("Interior"), p.interior === null ? null : p.interior ? t("Yes") : t("No")],
    [t("Interior Name"), p.interior ? p.interior_name : null],
    [t("Total SQFT"), p.total_sqft != null ? String(p.total_sqft) : null],
    [t("Reference"), referenceLabel(p.source, t)],
    [t("GST Status"), p.gst_status === "with_gst" ? t("With GST") : p.gst_status === "without_gst" ? t("Without GST") : null],
  ];

  return (
    <div className="space-y-6">
      <Link to="/dashboard" onClick={() => triggerForRoute("/dashboard")} className="inline-flex items-center gap-1 text-sm font-light text-muted-foreground"><ArrowLeft className="size-4" /> {t("Dashboard")}</Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-2xl sm:text-3xl">{projectLabel(p)}</h1>
          {p.project_amount != null && (<p className="mt-1 text-sm font-light text-muted-foreground">{t("Project amount")} <Money value={Number(p.project_amount)} /></p>)}
        </div>
        <div className="flex gap-2">
          <PdfDownloadButton project={p} className="h-11" />
          <NavButton to="/projects/$id/edit" params={{ id }} icon={<Pencil className="size-4" />} className="h-11 flex-1 sm:flex-none">{t("Edit Project")}</NavButton>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="h-11" disabled={del.isPending} aria-label={t("Delete project")}>
                {del.isPending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("Delete this project?")}</AlertDialogTitle>
                <AlertDialogDescription>{t("This removes the project and all of its expenses. It cannot be undone.")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={del.isPending}>{t("Cancel")}</AlertDialogCancel>
                <AlertDialogAction disabled={del.isPending} onClick={(e) => { e.preventDefault(); if (!del.isPending) del.mutate(); }}>
                  {del.isPending && <Loader2 className="size-4 animate-spin" />}
                  {del.isPending ? t("Saving…") : t("Delete")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-6">
          <section className="rounded-3xl border border-border bg-card p-4 sm:p-6">
            <h2 className="mb-4 text-lg">{t("Project Details")}</h2>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {details.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="text-xs font-light uppercase tracking-wide text-muted-foreground">{k}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap break-words">
                    {k === t("Phone Number") ? (
                      <a
                        href={`tel:${v}`}
                        className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                      >
                        <Phone className="size-3.5 shrink-0" />
                        <span>{v}</span>
                      </a>
                    ) : (
                      v
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="rounded-3xl border border-border bg-card p-4 sm:p-6">
            <h2 className="mb-4 text-lg">{t("Expenses")}</h2>
            <div className="space-y-4">
              {CATEGORIES.map((c) => {
                const list = p.expenses.filter((e) => e.expense_category === c.key);
                const total = list.reduce((a, e) => a + entryTotal(e), 0);
                return (
                  <div key={c.key} className="rounded-3xl border border-border p-1.5">
                    <div className="flex items-center justify-between gap-3 rounded-full bg-card px-5 py-2.5">
                      <span>{t(c.label)}</span><span><Money value={total} /></span>
                    </div>
                    {list.length === 0 ? (
                      <p className="px-5 py-3 text-sm font-light text-muted-foreground">{t("No entries")}</p>
                    ) : (
                      <ul className="divide-y divide-border text-sm">
                        {list.map((e) => (
                          <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-5 py-3">
                            <div className="min-w-0">
                              <p className="break-words">{e.name}</p>
                              <p className="font-light text-muted-foreground"><Money value={Number(e.price)} /> × {Number(e.quantity)}</p>
                            </div>
                            <span className="shrink-0"><Money value={entryTotal(e)} /></span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
        <div><FinancialSummary amount={p.project_amount} expenses={p.expenses} showChart /></div>
      </div>
    </div>
  );
}
