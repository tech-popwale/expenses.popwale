import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { TwinOrbit } from "@/components/ui/twin-orbit";

const MIN_DISPLAY_MS = 350;

const FullscreenLoaderContext = createContext({
  triggerForRoute: (_to: string) => {},
});

export function useFullscreenLoader() {
  return useContext(FullscreenLoaderContext);
}

/** Provides a fullscreen TwinOrbit loading overlay across route transitions in the app. */
export function FullscreenLoaderProvider({
  isRouting,
  pendingPathname,
  currentPathname,
  children,
}: {
  isRouting: boolean;
  pendingPathname: string;
  currentPathname: string;
  children: ReactNode;
}) {
  const [triggered, setTriggered] = useState(false);
  const [minElapsed, setMinElapsed] = useState(true);
  const timerRef = useRef<number | null>(null);

  const triggerForRoute = useCallback(
    (to: string) => {
      if (!to || currentPathname === to) return;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      setTriggered(true);
      setMinElapsed(false);
      timerRef.current = window.setTimeout(() => {
        setMinElapsed(true);
        timerRef.current = null;
      }, MIN_DISPLAY_MS);
    },
    [currentPathname],
  );

  useEffect(() => {
    if (triggered && minElapsed && !isRouting) {
      setTriggered(false);
    }
  }, [triggered, minElapsed, isRouting]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const routeLoading = isRouting && pendingPathname !== currentPathname;
  const show = triggered || routeLoading;

  return (
    <FullscreenLoaderContext.Provider value={{ triggerForRoute }}>
      {children}
      {show && (
        <div
          aria-live="polite"
          aria-busy="true"
          data-testid="fullscreen-twin-orbit"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-background/85 backdrop-blur-sm animate-in fade-in-0 duration-150"
        >
          <TwinOrbit className="size-8 text-primary" />
        </div>
      )}
    </FullscreenLoaderContext.Provider>
  );
}
