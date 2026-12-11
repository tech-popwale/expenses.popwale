import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "superadmin";
export function accessDestination(role: AppRole | null) {
  return role === "admin" || role === "superadmin" ? "/dashboard" : "/pending-verification";
}

export const accessQuery = (userId: string) => queryOptions({
  queryKey: ["access", userId],
  staleTime: 0,
  retry: false,
  queryFn: () => getAccessRole(userId),
});

export async function getAccessRole(userId: string): Promise<AppRole | null> {
    const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId).abortSignal(AbortSignal.timeout(12000)).maybeSingle();
    if (error) throw new Error("Could not check your access. Please try again.");
    return data?.role ?? null;
}

export async function signInDestination(userId: string) {
  return accessDestination(await getAccessRole(userId));
}