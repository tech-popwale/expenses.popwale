import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PROJECT_TYPES } from "@/lib/calc";
import { phoneNumberSchema } from "@/lib/project-validation";

export interface Expense {
  id?: string;
  expense_category: string;
  name: string;
  price: number | string | null;
  quantity: number | string | null;
}

export interface ProjectInput {
  project_name: string | null;
  project_timestamp: string;
  client_name: string;
  phone_number: string;
  address: string | null;
  interior: boolean | null;
  interior_name: string | null;
  project_type: string;
  other_project_type: string | null;
  city: string | null;
  project_amount: number | null;
  total_sqft: number | null;
  source: string | null;
  gst_status: string | null;
}

export type Project = ProjectInput & { id: string; expenses: Expense[] };

export const projectsQuery = () =>
  queryOptions({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*, expenses(id, expense_category, name, price, quantity)")
        .order("project_timestamp", { ascending: false });
      if (error) throw error;
      return data as unknown as Project[];
    },
  });

export const projectQuery = (id: string) =>
  queryOptions({
    queryKey: ["projects", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*, expenses(id, expense_category, name, price, quantity, created_at)")
        .eq("id", id)
        .order("created_at", { referencedTable: "expenses" })
        .maybeSingle();
      if (error) throw error;
      return data as unknown as Project | null;
    },
  });

export async function saveProject(id: string | null, input: ProjectInput, expenses: Expense[]) {
  phoneNumberSchema.parse(input.phone_number);
  let projectId = id;
  if (projectId) {
    const { error } = await supabase.from("projects").update(input).eq("id", projectId);
    if (error) throw error;
    const { error: delErr } = await supabase.from("expenses").delete().eq("project_id", projectId);
    if (delErr) throw delErr;
  } else {
    const { data, error } = await supabase.from("projects").insert(input).select("id").single();
    if (error) throw error;
    projectId = data.id;
  }
  if (!projectId) throw new Error("Could not save project");
  if (expenses.length) {
    const rows = expenses.map((e) => ({
      project_id: projectId,
      expense_category: e.expense_category,
      name: e.name.trim(),
      price: Number(e.price),
      quantity: Number(e.quantity),
    }));
    const { error } = await supabase.from("expenses").insert(rows);
    if (error) throw error;
  }
  return projectId;
}

export async function deleteProject(id: string) {
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw error;
}

export function projectLabel(p: Pick<Project, "project_name" | "project_type" | "other_project_type" | "client_name">) {
  if (p.project_name) return p.project_name;
  const t = p.project_type === "other" ? p.other_project_type : PROJECT_TYPES.find((x) => x.key === p.project_type)?.label;
  return `${t ?? "Project"} · ${p.client_name}`;
}
