import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole } from "./access";

export interface ManagedUser {
  id: string;
  full_name: string | null;
  email: string | null;
  created_at: string;
  role: AppRole | null;
}
export const USERS_PER_PAGE = 20;
export const usersQuery = (viewerId: string, page: number, search: string) => queryOptions({
  queryKey: ["users", viewerId, page, search],
  retry: false,
  queryFn: async () => {
    let query = supabase.from("profiles").select("id,full_name,email,created_at", { count: "exact" }).order("created_at", { ascending: false }).order("id").range((page - 1) * USERS_PER_PAGE, page * USERS_PER_PAGE - 1);
    const term = search.replace(/[%,_()\\]/g, " ").trim();
    if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
    const { data, error, count } = await query.abortSignal(AbortSignal.timeout(12000));
    if (error) throw new Error("Could not load users. Please try again.");
    const profiles = data ?? [];
    if (!profiles.length) return { users: [] as ManagedUser[], count: count ?? 0 };
    const roles = await supabase.from("user_roles").select("user_id,role").in("user_id", profiles.map((p) => p.id)).abortSignal(AbortSignal.timeout(12000));
    if (roles.error) throw new Error("Could not load roles. Please try again.");
    return { users: profiles.map((p) => ({ ...p, role: roles.data?.find((r) => r.user_id === p.id)?.role ?? null })), count: count ?? 0 };
  },
});

export async function assignRole(user: ManagedUser, role: AppRole | null) {
  const { error } = await supabase.rpc("assign_user_role", { _user_id: user.id, _role: role ?? "pending", _expected_role: user.role ?? "pending" }).abortSignal(AbortSignal.timeout(12000));
  if (error) throw new Error(error.message);
}

export async function deleteUserAccount(userId: string) {
  const { error } = await supabase.rpc("delete_user_account", { _user_id: userId }).abortSignal(AbortSignal.timeout(12000));
  if (error) throw new Error(error.message);
}