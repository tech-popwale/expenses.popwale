import { useLanguage, Text } from "@/lib/language";
import type React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search } from "lucide-react";
import { projectsQuery, projectLabel } from "@/lib/projects";
import { summarize } from "@/lib/calc";
import { paginateProjects } from "@/lib/project-pagination";
import { Money } from "@/components/app/Money";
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

const fmtDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

function Dashboard() {
  const { t, language, locale, errorText } = useLanguage();
  const { data } = useSuspenseQuery(projectsQuery());
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = (search.q ?? "").toLowerCase();
  const sort: Sort = SORTS.some((s) => s.key === search.sort) ? (search.sort as Sort) : "date_desc";

  const rows = data.map((p) => ({ p, s: summarize(p.project_amount, p.expenses) }));
  const totals = rows.reduce(
    (a, r) => ({ value: a.value + r.s.projectAmount, exp: a.exp + r.s.totalExpenses }),
    { value: 0, exp: 0 },
  );
  const list = rows
    .filter(({ p }) => !q || projectLabel(p).toLowerCase().includes(q) || p.client_name.toLowerCase().includes(q))
    .sort((a, b) => {
      const [field, dir] = sort.split("_") as [string, string];
      const v = (r: (typeof rows)[number]) =>
        field === "date" ? new Date(r.p.project_timestamp).getTime() : field === "amount" ? r.s.projectAmount : r.s.netProfit;
      return dir === "asc" ? v(a) - v(b) : v(b) - v(a);
    });
  const pagination = paginateProjects(list, search.page ?? 1);
  const goToPage = (page: number) => void navigate({ search: (prev) => ({ ...prev, page }) });

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl">{t("Dashboard")}</h1>
          <p className="mt-1 text-sm font-light text-muted-foreground">{t("All your saved projects")}</p>
        </div>
        <Button asChild className="h-11 shrink-0">
          <Link to="/projects/new"><Plus className="size-4" /> {t("Create Project")}</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("Total Projects")} value={String(data.length)} />
        <Stat label={t("Total Project Value")} value={<Money value={totals.value} />} />
        <Stat label={t("Total Expenses")} value={<Money value={totals.exp} />} />
        <Stat label={t("Total Profit")} value={<Money value={totals.value - totals.exp} />} tone={totals.value - totals.exp < 0 ? "neg" : "pos"} />
      </div>

      <section className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg">{t("All Projects")}</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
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
                className="h-10 pl-10 sm:w-64"
              />
            </div>
            <Select value={sort} onValueChange={(v) => void navigate({ search: (prev) => ({ ...prev, sort: v, page: 1 }), replace: true })}>
              <SelectTrigger className="h-10 sm:w-48" aria-label={t("Sort by")}><SelectValue /></SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {list.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-light text-muted-foreground">{data.length ? t("No projects match your search.") : t("No projects yet.")}</p>
            {!data.length && (
              <Button asChild variant="outline" className="mt-4"><Link to="/projects/new"><Plus className="size-4" /> {t("Create your first project")}</Link></Button>
            )}
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border md:hidden">
              {pagination.items.map(({ p, s }) => (
                <li key={p.id} className="p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div className="min-w-0">
                        <p className="truncate">{projectLabel(p)}</p>
                        <p className="truncate text-sm font-light text-muted-foreground">{p.client_name} · {p.phone_number}</p>
                        <p className="text-xs font-light text-muted-foreground">{fmtDate(p.project_timestamp)}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm"><Money value={s.projectAmount} /></p>
                        <p className={`text-sm ${s.netProfit < 0 ? "text-destructive" : "text-primary"}`}><Money value={s.netProfit} /></p>
                      </div>
                    </div>
                  <div className="mt-4 flex gap-2">
                    <Button asChild variant="outline" className="h-10 flex-1 bg-card shadow-none"><Link to="/projects/$id" params={{ id: p.id }}><Eye className="size-4" /> {t("View Details")}</Link></Button>
                    <Button asChild variant="ghost" className="h-10"><Link to="/projects/$id/edit" params={{ id: p.id }}><Pencil className="size-4" /> {t("Edit")}</Link></Button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr className="border-b border-border">
                    {[t("Project"), t("Client"), t("Phone"), t("Date"), t("Project Amount"), t("Expenses"), t("Net Profit"), t("Action")].map((h, i) => (
                      <th key={h} className={`px-4 py-3 font-light ${i >= 4 && i <= 6 ? "text-right" : ""}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pagination.items.map(({ p, s }) => (
                    <tr key={p.id}>
                      <td className="max-w-56 truncate px-4 py-3">{projectLabel(p)}</td>
                      <td className="px-4 py-3 font-light">{p.client_name}</td>
                      <td className="px-4 py-3 font-light">{p.phone_number}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-light">{fmtDate(p.project_timestamp)}</td>
                      <td className="px-4 py-3 text-right"><Money value={s.projectAmount} /></td>
                      <td className="px-4 py-3 text-right font-light"><Money value={s.totalExpenses} /></td>
                      <td className={`px-4 py-3 text-right ${s.netProfit < 0 ? "text-destructive" : "text-primary"}`}><Money value={s.netProfit} /></td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex gap-2">
                          <Button asChild variant="outline" size="sm" className="bg-card shadow-none"><Link to="/projects/$id" params={{ id: p.id }}><Eye className="size-4" /> {t("View")}</Link></Button>
                          <Button asChild variant="ghost" size="sm"><Link to="/projects/$id/edit" params={{ id: p.id }}><Pencil className="size-4" /> {t("Edit")}</Link></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav aria-label={t("Project pagination")} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4">
              <p className="text-xs font-light text-muted-foreground">{pagination.start}–{pagination.end} of {list.length} projects</p>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="icon" className="size-10 bg-card shadow-none" aria-label={t("Previous page")} title={t("Previous page")} disabled={pagination.page === 1} onClick={() => goToPage(pagination.page - 1)}><ChevronLeft className="size-4" /></Button>
                <span className="min-w-20 text-center text-xs tabular-nums" aria-live="polite">Page {pagination.page} of {pagination.pageCount}</span>
                <Button type="button" variant="outline" size="icon" className="size-10 bg-card shadow-none" aria-label={t("Next page")} title={t("Next page")} disabled={pagination.page === pagination.pageCount} onClick={() => goToPage(pagination.page + 1)}><ChevronRight className="size-4" /></Button>
              </div>
            </nav>
          </>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "pos" | "neg" }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-4">
      <p className="text-xs font-light uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 truncate text-lg sm:text-2xl ${tone === "neg" ? "text-destructive" : tone === "pos" ? "text-primary" : ""}`}>{value}</p>
    </div>
  );
}
