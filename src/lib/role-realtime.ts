import { supabase } from "@/integrations/supabase/client";

const ROLE_CHANNEL = "role-updates";
const ROLE_EVENT = "role-changed";

function isOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine;
}

/** Broadcasts a role change on the shared Realtime channel so affected users re-verify immediately. */
export async function broadcastRoleChange(userId: string) {
  if (!isOnline()) return;
  try {
    await supabase.channel(ROLE_CHANNEL).send({
      type: "broadcast",
      event: ROLE_EVENT,
      payload: { userId },
    });
  } catch {
    // Realtime broadcast is best-effort; postgres_changes and polling still apply.
  }
}

/** Subscribes to realtime database and broadcast role changes while online, pausing cleanly offline. */
export function subscribeToRoleChanges(onChange: (changedUserId?: string) => void) {
  let channel: ReturnType<typeof supabase.channel> | null = null;

  const connect = () => {
    if (channel || !isOnline()) return;
    channel = supabase
      .channel(ROLE_CHANNEL)
      .on("postgres_changes", { event: "*", schema: "public", table: "user_roles" }, (payload) => {
        const row = (payload.new && typeof payload.new === "object" && "user_id" in payload.new
          ? payload.new
          : payload.old) as { user_id?: string } | undefined;
        onChange(row?.user_id);
      })
      .on("broadcast", { event: ROLE_EVENT }, ({ payload }) => {
        const changedUserId = (payload as { userId?: string } | undefined)?.userId;
        onChange(changedUserId);
      })
      .subscribe();
  };

  const disconnect = () => {
    if (!channel) return;
    const active = channel;
    channel = null;
    void supabase.removeChannel(active);
  };

  const handleOnline = () => {
    connect();
    onChange();
  };

  connect();

  if (typeof window !== "undefined") {
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", disconnect);
  }

  return () => {
    if (typeof window !== "undefined") {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", disconnect);
    }
    disconnect();
  };
}
