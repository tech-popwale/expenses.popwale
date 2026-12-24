import { useLanguage } from "@/lib/language";
import { useFullscreenLoader } from "@/components/app/FullscreenLoader";
import { Money } from "./Money";
import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CATEGORIES, PROJECT_TYPES, entryTotal, isComplete } from "@/lib/calc";
import { saveProject, type Expense, type Project } from "@/lib/projects";
import { FinancialSummary } from "./FinancialSummary";
import { ProjectDatePicker } from "./ProjectDatePicker";
import { normalizePhoneNumber, phoneNumberSchema } from "@/lib/project-validation";
import { parseReference, serializeReference } from "@/lib/project-reference";
import { ReferenceField } from "./ReferenceField";

type Row = Expense & { key: string };
let seq = 0;
const nextKey = () => `row-${++seq}`;

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

export function ProjectForm({ project }: { project?: Project }) {
  const { t, errorText } = useLanguage();
  const { triggerForRoute } = useFullscreenLoader();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [f, setF] = useState({
    project_name: project?.project_name ?? "",
    project_timestamp: toLocalInput(project?.project_timestamp ?? new Date().toISOString()),
    client_name: project?.client_name ?? "",
    phone_number: project?.phone_number ?? "",
    address: project?.address ?? "",
    interior: project?.interior === true ? "yes" : project?.interior === false ? "no" : "",
    interior_name: project?.interior_name ?? "",
    project_type: project?.project_type ?? "",
    other_project_type: project?.other_project_type ?? "",
    city: project?.city ?? "",
    project_amount: project?.project_amount != null ? String(project.project_amount) : "",
    total_sqft: project?.total_sqft != null ? String(project.total_sqft) : "",
    ...parseReference(project?.source),
    gst_status: project?.gst_status ?? "",
  });
  const [rows, setRows] = useState<Row[]>(() =>
    (project?.expenses ?? []).map((e) => ({ ...e, key: nextKey() })),
  );
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const mutation = useMutation({
    mutationKey: ["save-project"],
    mutationFn: async () => {
      const opt = (v: string) => (v.trim() ? v.trim() : null);
      return saveProject(
        project?.id ?? null,
        {
          project_name: opt(f.project_name),
          project_timestamp: new Date(f.project_timestamp).toISOString(),
          client_name: f.client_name.trim(),
          phone_number: f.phone_number.trim(),
          address: opt(f.address),
          interior: f.interior === "yes" ? true : f.interior === "no" ? false : null,
          interior_name: f.interior === "yes" ? opt(f.interior_name) : null,
          project_type: f.project_type,
          other_project_type: f.project_type === "other" ? opt(f.other_project_type) : null,
          city: opt(f.city),
          project_amount: f.project_amount === "" ? null : Number(f.project_amount),
          total_sqft: f.total_sqft === "" ? null : Number(f.total_sqft),
          source: serializeReference(f.reference, f.remarks),
          gst_status: f.gst_status || null,
        },
        rows.filter(isComplete),
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success(project ? t("Project updated") : t("Project created"));
      triggerForRoute("/dashboard");
      void navigate({ to: "/dashboard" });
    },
    onError: (e) => toast.error(e instanceof Error ? errorText(e.message) : t("Could not save project")),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (mutation.isPending) return;
    const phone = phoneNumberSchema.safeParse(f.phone_number);
    if (!phone.success) return void toast.error(t("Phone number must contain exactly 10 digits"));
    if (!f.project_type) return void toast.error(t("Choose a project type"));
    if (f.reference === "Other" && !f.remarks.trim()) return void toast.error(t("Enter remarks for Other reference"));
    const incomplete = rows.filter((r) => !isComplete(r) && (r.name || r.price !== "" || r.quantity !== ""));
    if (incomplete.length) return void toast.error(t("Some expense entries are incomplete. Fill in Name, Price and QTY or remove them."));
    mutation.mutate();
  }

  const updateRow = (key: string, patch: Partial<Expense>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <form id="project-form" onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="space-y-6">
        <Section title={t("Project Details")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Project Name")} id="project_name">
              <Input id="project_name" value={f.project_name} onChange={(e) => set("project_name")(e.target.value)} className="h-11" />
            </Field>
            <Field label={t("Project Date & Time")} id="project_timestamp" required>
              <ProjectDatePicker value={f.project_timestamp} onChange={set("project_timestamp")} />
            </Field>
            <Field label={t("Client Name")} id="client_name" required>
              <Input id="client_name" required value={f.client_name} onChange={(e) => set("client_name")(e.target.value)} className="h-11" />
            </Field>
            <Field label={t("Phone Number")} id="phone_number" required>
              <Input id="phone_number" type="tel" inputMode="numeric" autoComplete="tel-national" minLength={10} maxLength={10} pattern="[0-9]{10}" title={t("Enter exactly 10 digits")} required value={f.phone_number} onChange={(e) => set("phone_number")(normalizePhoneNumber(e.target.value))} className="h-11" />
            </Field>
            <Field label={t("Address")} id="address" className="sm:col-span-2">
              <Textarea id="address" rows={2} value={f.address} onChange={(e) => set("address")(e.target.value)} />
            </Field>
            <Field label={t("City")} id="city">
              <Textarea id="city" rows={1} value={f.city} onChange={(e) => set("city")(e.target.value)} className="min-h-11" />
            </Field>
            <ReferenceField value={f.reference} remarks={f.remarks} onChange={set("reference")} onRemarksChange={set("remarks")} />
            <Field label={t("Project Amount (₹)")} id="project_amount">
              <Input id="project_amount" type="number" inputMode="decimal" min={0} step="0.01" value={f.project_amount} onChange={(e) => set("project_amount")(e.target.value)} className="h-11" />
            </Field>
            <Field label={t("Total SQFT")} id="total_sqft">
              <Input id="total_sqft" type="number" inputMode="decimal" min={0} step="0.01" value={f.total_sqft} onChange={(e) => set("total_sqft")(e.target.value)} className="h-11" />
            </Field>
          </div>

          <div className="mt-6 space-y-6">
            <Choice label={t("Interior")} value={f.interior} onChange={(v) => setF((p) => ({ ...p, interior: v, interior_name: v === "no" ? "" : p.interior_name }))}
              options={[{ key: "yes", label: t("Yes") }, { key: "no", label: t("No") }]} />
            {f.interior === "yes" && (
              <Field label={t("Interior Name")} id="interior_name" required>
                <Textarea id="interior_name" required rows={2} value={f.interior_name} onChange={(e) => set("interior_name")(e.target.value)} />
              </Field>
            )}
            <Choice label={t("Project Type")} required value={f.project_type} onChange={(v) => setF((p) => ({ ...p, project_type: v, other_project_type: v === "other" ? p.other_project_type : "" }))}
              options={PROJECT_TYPES.map((pt) => ({ key: pt.key, label: t(pt.label) }))} />
            {f.project_type === "other" && (
              <Field label={t("Other Project Type")} id="other_project_type" required>
                <Textarea id="other_project_type" required rows={2} value={f.other_project_type} onChange={(e) => set("other_project_type")(e.target.value)} />
              </Field>
            )}
            <Choice label={t("GST Status")} value={f.gst_status} onChange={set("gst_status")}
              options={[{ key: "with_gst", label: t("With GST") }, { key: "without_gst", label: t("Without GST") }]} />
          </div>
        </Section>

        <Section title={t("Expenses")}>
          <div className="space-y-6">
            {CATEGORIES.map((c) => {
              const list = rows.filter((r) => r.expense_category === c.key);
              const total = list.reduce((a, r) => a + entryTotal(r), 0);
              return (
                <div key={c.key} className="rounded-3xl border border-border p-1.5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-full bg-card py-1.5 pl-5 pr-1.5">
                    <p className="min-w-0 leading-tight"><span className="block truncate">{t(c.label)}</span><span className="block text-sm text-muted-foreground"><Money value={total} /></span></p>
                    <Button type="button" variant="outline" className="h-11 w-24 shrink-0 bg-card px-3 shadow-none sm:w-44" aria-label={t("Add {category}", { category: t(c.label) })}
                      onClick={() => setRows((rs) => [...rs, { key: nextKey(), expense_category: c.key, name: "", price: "", quantity: "" }])}>
                      <Plus className="size-4" /><span>{t("Add")}<span className="hidden sm:inline"> {t(c.label)}</span></span>
                    </Button>
                  </div>
                  {list.length > 0 && (
                    <ul className="divide-y divide-border">
                      {list.map((r, i) => (
                        <li key={r.key} className="grid grid-cols-2 gap-3 px-3.5 py-4 sm:grid-cols-[minmax(0,1fr)_120px_96px_110px_auto] sm:items-end sm:px-4">
                          <div className="col-span-2 space-y-1 sm:col-span-1">
                            <Label htmlFor={`${r.key}-name`} className="text-xs font-light">{t("Name")}</Label>
                            <Textarea id={`${r.key}-name`} rows={1} value={r.name} onChange={(e) => updateRow(r.key, { name: e.target.value })} className="min-h-10" aria-label={t("{category} entry {number} name", { category: t(c.label), number: i + 1 })} />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor={`${r.key}-price`} className="text-xs font-light">{t("Price (₹)")}</Label>
                            <Input id={`${r.key}-price`} type="number" inputMode="decimal" min={0} step="0.01" value={r.price ?? ""} onChange={(e) => updateRow(r.key, { price: e.target.value })} className="h-10" />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor={`${r.key}-qty`} className="text-xs font-light">{t("QTY")}</Label>
                            <Input id={`${r.key}-qty`} type="number" inputMode="decimal" min={0} step="0.01" value={r.quantity ?? ""} onChange={(e) => updateRow(r.key, { quantity: e.target.value })} className="h-10" />
                          </div>
                          <div className="flex h-10 items-center text-sm sm:justify-end"><Money value={entryTotal(r)} /></div>
                          <div className="flex h-10 items-center justify-end">
                            <Button type="button" variant="ghost" size="icon" aria-label={t("Remove {category} entry {number}", { category: t(c.label), number: i + 1 })} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
      </div>

      <div className="space-y-4 lg:sticky lg:top-6">
        <FinancialSummary amount={f.project_amount} expenses={rows} />
        <div className={project ? "hidden gap-2 sm:flex" : "flex gap-2"}>
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1"
            disabled={mutation.isPending}
            onClick={() => {
              triggerForRoute("/dashboard");
              void navigate({ to: "/dashboard" });
            }}
          >
            {t("Cancel")}
          </Button>
          <Button type="submit" className="h-11 flex-1" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
            {mutation.isPending ? t("Saving…") : project ? t("Save changes") : t("Save project")}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-4 sm:p-6">
      <h2 className="mb-4 text-lg">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, id, required, className, children }: { label: string; id: string; required?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}{required && <span className="text-primary"> *</span>}</Label>
      {children}
    </div>
  );
}

function Choice({ label, value, onChange, options, required }: { label: string; value: string; onChange: (v: string) => void; options: { key: string; label: string }[]; required?: boolean }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm">{label}{required && <span className="text-primary"> *</span>}</legend>
      <RadioGroup value={value} onValueChange={onChange} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Label key={o.key} className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-input px-4 font-light has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent">
            <RadioGroupItem value={o.key} />
            {o.label}
          </Label>
        ))}
      </RadioGroup>
    </fieldset>
  );
}
