import { supabase } from "@/integrations/supabase/client";

export type ProjectStatus = "in_process" | "completed";

const STATUS_STORAGE_KEY = "popwale-project-statuses";

function readLocalStatuses(): Record<string, ProjectStatus> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STATUS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const result: Record<string, ProjectStatus> = {};
    for (const [id, val] of Object.entries(parsed)) {
      if (val === "in_process" || val === "completed") result[id] = val;
    }
    return result;
  } catch {
    return {};
  }
}

function writeLocalStatus(projectId: string, status: ProjectStatus) {
  if (typeof window === "undefined") return;
  try {
    const current = readLocalStatuses();
    current[projectId] = status;
    localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota/restriction issues; in-memory query cache still updates.
  }
}

/** Resolves a project's status from the backend field when present, falling back to local status map. */
export function resolveProjectStatus(
  project: { id: string; status?: string | null },
  localMap: Record<string, ProjectStatus> = readLocalStatuses(),
): ProjectStatus {
  if (project.status === "completed" || project.status === "in_process") {
    return project.status;
  }
  return localMap[project.id] ?? "in_process";
}

export function getStoredProjectStatuses(): Record<string, ProjectStatus> {
  return readLocalStatuses();
}

/** Updates a project's status in Supabase when the status column exists, or persists locally. */
export async function updateProjectStatus(projectId: string, status: ProjectStatus): Promise<ProjectStatus> {
  writeLocalStatus(projectId, status);
  const { error } = await supabase
    .from("projects")
    .update({ status } as never)
    .eq("id", projectId);

  // If the database schema doesn't have the optional `status` column yet, local status still applies cleanly.
  if (error && !/status|schema cache|column/i.test(error.message)) {
    throw error;
  }
  return status;
}
