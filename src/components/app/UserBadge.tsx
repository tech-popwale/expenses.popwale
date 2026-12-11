import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function joinedNames(source: Record<string, unknown>): string | null {
  const first = nonEmptyString(source["given_name"]);
  const last = nonEmptyString(source["family_name"]);
  const combined = [first, last].filter(Boolean).join(" ").trim();
  return combined || null;
}

/** Extracts display name, avatar URL, and fallback initial from Supabase/Google user metadata. */
export function getUserDisplayProfile(user: Pick<User, "email" | "user_metadata" | "identities">) {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const googleIdentity = user.identities?.find((item) => item.provider === "google");
  const googleData = (googleIdentity?.identity_data ?? {}) as Record<string, unknown>;

  const name =
    nonEmptyString(meta["full_name"]) ??
    nonEmptyString(meta["name"]) ??
    joinedNames(meta) ??
    nonEmptyString(googleData["full_name"]) ??
    nonEmptyString(googleData["name"]) ??
    joinedNames(googleData) ??
    nonEmptyString(user.email) ??
    "";

  const avatarUrl =
    nonEmptyString(meta["avatar_url"]) ??
    nonEmptyString(meta["picture"]) ??
    nonEmptyString(googleData["avatar_url"]) ??
    nonEmptyString(googleData["picture"]);

  const initial = (name.charAt(0) || "U").toUpperCase();
  return { name, avatarUrl, initial };
}

/** Fine-lined circular avatar and name badge shown in the header on desktop and mobile. */
export function UserBadge({
  user,
  mobile = false,
}: {
  user: Pick<User, "email" | "user_metadata" | "identities">;
  mobile?: boolean;
}) {
  const { name, avatarUrl, initial } = getUserDisplayProfile(user);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (!name && !avatarUrl) return null;

  return (
    <div className={mobile ? "flex min-w-0 items-center gap-2 sm:hidden" : "hidden min-w-0 items-center gap-2.5 sm:flex"}>
      {!mobile && <div className="h-6 w-px shrink-0 bg-border/90" aria-hidden="true" />}
      <div className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-accent text-xs font-medium text-primary">
        {avatarUrl && !imgError ? (
          <img
            src={avatarUrl}
            alt={name || "User"}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="size-full object-cover"
          />
        ) : (
          <span>{initial}</span>
        )}
      </div>
      {name && (
        <span className={mobile ? "max-w-28 truncate text-sm font-medium text-foreground" : "max-w-44 truncate text-sm font-medium text-foreground"}>
          {name}
        </span>
      )}
    </div>
  );
}
