import { useLanguage, Text } from "@/lib/language";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, ChevronLeft, ChevronRight, Eye, EyeOff, FileDown, Loader2, Lock, Pencil, Phone, Plus, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { projectsQuery, projectLabel, type Project } from "@/lib/projects";
import { getStoredProjectStatuses, resolveProjectStatus, updateProjectStatus, type ProjectStatus } from "@/lib/project-status";
import { summarize } from "@/lib/calc";
import { paginateProjects } from "@/lib/project-pagination";
import { Money } from "@/components/app/Money";
import { NavButton } from "@/components/app/NavButton";
import { PinUnlockDialog } from "@/components/app/PinUnlockDialog";
import { SUMMARY_AUTO_LOCK_MS, SummaryStats } from "@/components/app/SummaryStats";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Sort = "date_desc" | "date_asc" | "amount_desc" | "amount_asc" | "profit_desc" | "profit_asc";
const SORTS: { key: Sort; label: string }[] = [
  { key: "date_desc", label: "Newest first" },
  { key: "date_asc", label: "Oldest first" },
  { key: "amount_desc", label: "Amount: high to low" },
  { key: "amount_asc", label: "Amount: low to high" },
  { key: "profit_desc", label: "Profit: high to low" },
  { key: "profit_asc", label: "Profit: low to high" },
];

export const Route = createFileRoute("/_authenticated/_approved/dashboard")({
  validateSearch: (s: Record<string, unknown>): { q?: string; sort?: string; page?: number } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["sort"] === "string" ? { sort: s["sort"] } : {}),
    ...(Number.isSafeInteger(Number(s["page"])) && Number(s["page"]) > 1 ? { page: Number(s["page"]) } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Dashboard · Popwale" },
      { name: "description", content: "All your projects, expenses and profit at a glance." },
      { property: "og:title", content: "Dashboard · Popwale" },
      { property: "og:description", content: "All your projects, expenses and profit at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery()),
  errorComponent: () => <p role="alert" className="py-10 text-center"><Text>Could not load projects. Please refresh and try again.</Text></p>,
  notFoundComponent: () => <p className="py-10 text-center"><Text>Dashboard not found.</Text></p>,
  component: Dashboard,
});

const fmtDate = (s: string, locale: string) => new Date(s).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });

function Dashboard() {
  const { t, locale, errorText } = useLanguage();
  const { data } = useSuspenseQuery(projectsQuery());
  const qc = useQueryClient();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = (search.q ?? "").toLowerCase();
  const sort: Sort = SORTS.some((s) => s.key === search.sort) ? (search.sort as Sort) : "date_desc";

  const [statusTab, setStatusTab] = useState<ProjectStatus>("in_process");
  const [completedUnlocked, setCompletedUnlocked] = useState(false);
  const [completedPinOpen, setCompletedPinOpen] = useState(false);
  const [pdfDownloadingId, setPdfDownloadingId] = useState<string | null>(null);
  const [localStatuses, setLocalStatuses] = useState<Record<string, ProjectStatus>>(() => getStoredProjectStatuses());

  useEffect(() => {
    if (!completedUnlocked) return undefined;
    const timer = window.setTimeout(() => {
      setCompletedUnlocked(false);
      setStatusTab("in_process");
    }, SUMMARY_AUTO_LOCK_MS);
    return () => window.clearTimeout(timer);
  }, [completedUnlocked]);

  useEffect(() => {
    const clearSecrets = () => {
      setCompletedUnlocked(false);
      setCompletedPinOpen(false);
      setStatusTab("in_process");
    };
    window.addEventListener("pagehide", clearSecrets);
    window.addEventListener("beforeunload", clearSecrets);
    return () => {
      window.removeEventListener("pagehide", clearSecrets);
      window.removeEventListener("beforeunload", clearSecrets);
    };
  }, []);

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ProjectStatus }) => updateProjectStatus(id, status),
    onSuccess: async (status, { id }) => {
      setLocalStatuses((prev) => ({ ...prev, [id]: status }));
      qc.setQueryData<Project[]>(["projects"], (prev) =>
        prev ? prev.map((item) => (item.id === id ? { ...item, status } : item)) : prev,
      );
      toast.success(status === "completed" ? t("Marked as completed") : t("Moved to in process"));
    },
    onError: (err) => {
      toast.error(err instanceof Error ? errorText(err.message) : t("Unable to complete this action. Please try again."));
    },
  });

  const rows = data.map((p) => ({
    p,
    s: summarize(p.project_amount, p.expenses),
    status: resolveProjectStatus(p as Project & { status?: string | null }, localStatuses),
  }));
  const totals = rows.reduce(
    (a, r) => ({ value: a.value + r.s.projectAmount, exp: a.exp + r.s.totalExpenses }),
    { value: 0, exp: 0 },
  );
  const inProcessCount = rows.filter((r) => r.status === "in_process").length;
  const completedCount = rows.filter((r) => r.status === "completed").length;

  const activeTab: ProjectStatus = statusTab === "completed" && completedUnlocked ? "completed" : "in_process";
  const list = rows
    .filter((r) => r.status === activeTab)
    .filter(({ p }) => !q || projectLabel(p).toLowerCase().includes(q) || p.client_name.toLowerCase().includes(q))
    .sort((a, b) => {
      const [field, dir] = sort.split("_") as [string, string];
      const v = (r: (typeof rows)[number]) =>
        field === "date" ? new Date(r.p.project_timestamp).getTime() : field === "amount" ? r.s.projectAmount : r.s.netProfit;
      return dir === "asc" ? v(a) - v(b) : v(b) - v(a);
    });
  const pagination = paginateProjects(list, search.page ?? 1);
  const goToPage = (page: number) => void navigate({ search: (prev) => ({ ...prev, page }) });

  const openTab = (tab: ProjectStatus) => {
    if (tab === "completed") {
      if (activeTab === "completed") return;
      setCompletedUnlocked(false);
      setCompletedPinOpen(true);
      return;
    }
    setCompletedUnlocked(false);
    setStatusTab("in_process");
    void navigate({ search: (prev) => ({ ...prev, page: 1 }), replace: true });
  };

  const handleDownloadPdf = (projectId: string) => {
    if (pdfDownloadingId === projectId) return;
    setPdfDownloadingId(projectId);
    window.setTimeout(() => {
      setPdfDownloadingId((current) => (current === projectId ? null : current));
      toast.info(t("PDF download coming soon"));
    }, 300);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="relative flex items-center justify-center">
        <h1 className="text-center text-2xl sm:text-3xl">{t("Dashboard")}</h1>
        <div className="hidden sm:absolute sm:right-0 sm:block">
          <NavButton to="/projects/new" icon={<Plus className="size-4" />} className="h-11 shrink-0">
            {t("Create Project")}
          </NavButton>
        </div>
      </div>

      <SummaryStats projectCount={data.length} totalValue={totals.value} totalExpenses={totals.exp} />

      <section className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium">{t("All Projects")}</h2>
            <Select value={sort} onValueChange={(v) => void navigate({ search: (prev) => ({ ...prev, sort: v, page: 1 }), replace: true })}>
              <SelectTrigger className="h-9 w-auto min-w-36 rounded-full px-3 text-xs sm:w-48 sm:text-sm" aria-label={t("Sort by")}><SelectValue /></SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => <SelectItem key={s.key} value={s.key}>{t(s.label)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("Search project or client")}
              aria-label={t("Search project or client")}
              defaultValue={search.q ?? ""}
              onChange={(e) => {
                const v = e.target.value;
                void navigate({ search: (prev) => { const { q: _q, page: _page, ...rest } = prev; return v ? { ...rest, q: v } : rest; }, replace: true });
              }}
              className="h-10 pl-10"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background p-1" role="tablist" aria-label={t("Project")}>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "in_process"}
                onClick={() => openTab("in_process")}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all duration-200 ${
                  activeTab === "in_process"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{t("In Process")}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${activeTab === "in_process" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {inProcessCount}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "completed"}
                onClick={() => openTab("completed")}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all duration-200 ${
                  activeTab === "completed"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {!completedUnlocked && <Lock className="size-3.5 shrink-0" />}
                <span>{t("Completed")}</span>
                {completedUnlocked && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${activeTab === "completed" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {completedCount}
                  </span>
                )}
              </button>
            </div>
            {completedUnlocked && activeTab === "completed" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCompletedUnlocked(false);
                  setStatusTab("in_process");
                }}
                className="h-8 gap-1.5 bg-card text-xs shadow-none"
              >
                <EyeOff className="size-3.5" />
                {t("Hide")}
              </Button>
            )}
          </div>
        </div>

        {list.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-light text-muted-foreground">
              {q
                ? t("No projects match your search.")
                : activeTab === "completed"
                  ? t("No completed projects yet.")
                  : data.length
                    ? t("No in-process projects.")
                    : t("No projects yet.")}
            </p>
            {!data.length && (
              <NavButton to="/projects/new" icon={<Plus className="size-4" />} variant="outline" className="mt-4">
                {t("Create your first project")}
              </NavButton>
            )}
          </div>
        ) : (
          <>
            <ul className="space-y-3 p-3 md:hidden">
              {pagination.items.map(({ p, s, status }) => {
                const isUpdating = statusMutation.isPending && statusMutation.variables?.id === p.id;
                const nextStatus: ProjectStatus = status === "completed" ? "in_process" : "completed";
                return (
                  <li key={p.id} className="rounded-3xl border border-border/90 bg-card p-4 shadow-xs">
                    <div className="min-w-0">
                      <p className="truncate text-xl font-medium text-foreground">{projectLabel(p)}</p>
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">
                        {t("Client")}: <span className="font-medium text-foreground">{p.client_name}</span>
                      </p>
                    </div>

                    <div className="my-3 border-t border-border/80" />

                    <div className="grid grid-cols-2 divide-x divide-border/80">
                      <div className="pr-3">
                        <p className="text-xs font-light text-muted-foreground">{t("Project Value")}</p>
                        <p className="mt-0.5 text-lg font-medium text-foreground"><Money value={s.projectAmount} /></p>
                      </div>
                      <div className="pl-3">
                        <p className="text-xs font-light text-muted-foreground">{t("Project Date")}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <Calendar className="size-4 shrink-0 text-muted-foreground" />
                          <span>{fmtDate(p.project_timestamp, locale)}</span>
                        </p>
                      </div>
                    </div>

                    <a
                      href={`tel:${p.phone_number}`}
                      aria-label={`${t("Phone")}: ${p.phone_number}`}
                      className="mt-3.5 flex items-center justify-between rounded-full bg-accent/80 px-4 py-2.5 transition-colors hover:bg-accent active:scale-[0.99]"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                        <Phone className="size-4 shrink-0 text-primary" />
                        <span>{p.phone_number}</span>
                      </span>
                      <span className="flex items-center gap-1 border-l border-border/80 pl-3 text-xs font-medium text-primary">
                        <span>{t("Call Now")}</span>
                        <ChevronRight className="size-3.5" />
                      </span>
                    </a>

                    <div className="mt-3.5 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
                      <NavButton to="/projects/$id" params={{ id: p.id }} icon={<Eye className="size-3.5 shrink-0" />} variant="outline" className="h-10 min-w-0 bg-card px-2.5 text-xs shadow-none">
                        <span className="truncate">{t("View Details")}</span>
                      </NavButton>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pdfDownloadingId === p.id}
                        onClick={() => handleDownloadPdf(p.id)}
                        className="h-10 min-w-0 bg-card px-2.5 text-xs shadow-none"
                      >
                        {pdfDownloadingId === p.id ? <Loader2 className="size-3.5 shrink-0 animate-spin" /> : <FileDown className="size-3.5 shrink-0" />}
                        <span className="truncate">{t("PDF")}</span>
                      </Button>
                      <NavButton to="/projects/$id/edit" params={{ id: p.id }} icon={<Pencil className="size-3.5 shrink-0" />} className="h-10 shrink-0 px-3.5 text-xs shadow-none">
                        {t("Edit")}
                      </NavButton>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={isUpdating}
                      onClick={() => {
                        if (!isUpdating) statusMutation.mutate({ id: p.id, status: nextStatus });
                      }}
                      className="mt-2 h-10 w-full gap-2 border-primary/30 bg-accent/40 text-primary shadow-none hover:bg-accent/70 hover:text-primary"
                    >
                      {isUpdating ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : status === "completed" ? (
                        <RotateCcw className="size-4" />
                      ) : (
                        <CheckCircle2 className="size-4" />
                      )}
                      <span>{status === "completed" ? t("Move to In Process") : t("Mark as Completed")}</span>
                    </Button>
                  </li>
                );
              })}
            </ul>
            <div className="hidden md:block">
              <table className="w-full table-fixed text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="w-[22%] px-3 py-3 font-medium">{t("Project")}</th>
                    <th className="w-[16%] px-3 py-3 font-medium">{t("Client")}</th>
                    <th className="w-[120px] px-2.5 py-3 font-medium">{t("Phone")}</th>
                    <th className="w-[98px] px-2.5 py-3 font-medium">{t("Date")}</th>
                    <th className="w-[106px] px-2.5 py-3 text-right font-medium">{t("Project Amount")}</th>
                    <th className="hidden w-[98px] px-2.5 py-3 text-right font-medium lg:table-cell">{t("Expenses")}</th>
                    <th className="w-[106px] px-2.5 py-3 text-right font-medium">{t("Net Profit")}</th>
                    <th className="w-[156px] px-3 py-3 text-right font-medium">{t("Action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pagination.items.map(({ p, s, status }) => {
                    const isUpdating = statusMutation.isPending && statusMutation.variables?.id === p.id;
                    const nextStatus: ProjectStatus = status === "completed" ? "in_process" : "completed";
                    const label = projectLabel(p);
                    return (
                      <tr key={p.id}>
                        <td className="px-3 py-3">
                          <span className="block truncate font-medium text-foreground" title={label}>{label}</span>
                        </td>
                        <td className="px-3 py-3">
                          <span className="block truncate font-medium text-foreground/90" title={p.client_name}>{p.client_name}</span>
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-3 font-light">
                          <a
                            href={`tel:${p.phone_number}`}
                            aria-label={`${t("Phone")}: ${p.phone_number}`}
                            className="inline-flex items-center gap-1.5 text-primary hover:underline"
                          >
                            <Phone className="size-3.5 shrink-0" />
                            <span>{p.phone_number}</span>
                          </a>
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-3 font-light">{fmtDate(p.project_timestamp, locale)}</td>
                        <td className="whitespace-nowrap px-2.5 py-3 text-right"><Money value={s.projectAmount} /></td>
                        <td className="hidden whitespace-nowrap px-2.5 py-3 text-right font-light lg:table-cell"><Money value={s.totalExpenses} /></td>
                        <td className={`whitespace-nowrap px-2.5 py-3 text-right ${s.netProfit < 0 ? "text-destructive" : "text-primary"}`}><Money value={s.netProfit} /></td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <NavButton
                              to="/projects/$id"
                              params={{ id: p.id }}
                              icon={<Eye className="size-3.5" />}
                              variant="outline"
                              size="icon"
                              aria-label={t("View Details")}
                              title={t("View Details")}
                              className="size-8 gap-0 rounded-full bg-card p-0 shadow-none"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              disabled={pdfDownloadingId === p.id}
                              onClick={() => handleDownloadPdf(p.id)}
                              aria-label={t("Download PDF")}
                              title={t("Download PDF")}
                              className="size-8 gap-0 rounded-full bg-card p-0 shadow-none"
                            >
                              {pdfDownloadingId === p.id ? <Loader2 className="size-3.5 animate-spin" /> : <FileDown className="size-3.5" />}
                            </Button>
                            <NavButton
                              to="/projects/$id/edit"
                              params={{ id: p.id }}
                              icon={<Pencil className="size-3.5" />}
                              size="icon"
                              aria-label={t("Edit")}
                              title={t("Edit")}
                              className="size-8 gap-0 rounded-full p-0 shadow-none"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              disabled={isUpdating}
                              onClick={() => {
                                if (!isUpdating) statusMutation.mutate({ id: p.id, status: nextStatus });
                              }}
                              aria-label={status === "completed" ? t("Move to In Process") : t("Mark as Completed")}
                              title={status === "completed" ? t("Move to In Process") : t("Mark as Completed")}
                              className="size-8 gap-0 rounded-full border-primary/30 bg-accent/40 p-0 text-primary shadow-none hover:bg-accent/70 hover:text-primary"
                            >
                              {isUpdating ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : status === "completed" ? (
                                <RotateCcw className="size-3.5" />
                              ) : (
                                <CheckCircle2 className="size-3.5" />
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <nav aria-label={t("Project pagination")} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4">
              <p className="text-xs font-light text-muted-foreground">{t("{start}–{end} of {count} projects", { start: pagination.start, end: pagination.end, count: list.length })}</p>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="icon" className="size-10 bg-card shadow-none" aria-label={t("Previous page")} title={t("Previous page")} disabled={pagination.page === 1} onClick={() => goToPage(pagination.page - 1)}><ChevronLeft className="size-4" /></Button>
                <span className="min-w-20 text-center text-xs tabular-nums" aria-live="polite">{t("Page {page} of {count}", { page: pagination.page, count: pagination.pageCount })}</span>
                <Button type="button" variant="outline" size="icon" className="size-10 bg-card shadow-none" aria-label={t("Next page")} title={t("Next page")} disabled={pagination.page === pagination.pageCount} onClick={() => goToPage(pagination.page + 1)}><ChevronRight className="size-4" /></Button>
              </div>
            </nav>
          </>
        )}
      </section>

      <PinUnlockDialog
        open={completedPinOpen}
        onOpenChange={setCompletedPinOpen}
        description={t("")}
        onVerified={() => {
          setCompletedUnlocked(true);
          setStatusTab("completed");
          void navigate({ search: (prev) => ({ ...prev, page: 1 }), replace: true });
        }}
      />
    </div>
  );
}
