import { supabase } from "@/integrations/supabase/client";

export async function signInWithGoogle(origin: string) {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth` },
  });
  if (error) throw error;
}