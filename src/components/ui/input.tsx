import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    React.useEffect(() => {
      const input = inputRef.current;
      if (!input || type !== "number") return;
      const preventWheelChange = (event: WheelEvent) => {
        if (document.activeElement === input) event.preventDefault();
      };
      input.addEventListener("wheel", preventWheelChange, { passive: false });
      return () => input.removeEventListener("wheel", preventWheelChange);
    }, [type]);
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-full border border-input bg-card px-4 py-1 text-base tracking-wide transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={(node) => {
          inputRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
