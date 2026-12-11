import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useFullscreenLoader } from "@/components/app/FullscreenLoader";
import { Button } from "@/components/ui/button";

type ButtonProps = Omit<ComponentProps<typeof Button>, "asChild" | "children">;

/** Navigation button that shows a loading spinner and blocks double clicks while transitioning. */
export function NavButton({
  to,
  params,
  icon,
  children,
  className,
  ...buttonProps
}: ButtonProps & {
  to: string;
  params?: Record<string, string>;
  icon: ReactNode;
  children?: ReactNode;
}) {
  const isLoading = useRouterState({ select: (s) => s.isLoading });
  const { triggerForRoute } = useFullscreenLoader();
  const [clicked, setClicked] = useState(false);

  useEffect(() => {
    if (!isLoading && clicked) {
      const id = window.setTimeout(() => setClicked(false), 180);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [isLoading, clicked]);

  const busy = clicked || (isLoading && clicked);

  return (
    <Button
      asChild
      {...buttonProps}
      className={`${className ?? ""} ${busy ? "pointer-events-none opacity-80" : ""}`}
    >
      <Link
        to={to as never}
        {...(params ? { params: params as never } : {})}
        aria-disabled={busy || undefined}
        onClick={(e) => {
          if (busy) {
            e.preventDefault();
            return;
          }
          setClicked(true);
          triggerForRoute(params?.["id"] ? to.replace("$id", params["id"]) : to);
        }}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : icon}
        {children}
      </Link>
    </Button>
  );
}
