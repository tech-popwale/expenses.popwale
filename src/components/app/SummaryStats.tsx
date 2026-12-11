import type React from "react";
import { useEffect, useState } from "react";
import { EyeOff, Lock } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { Money } from "@/components/app/Money";
import { PinUnlockDialog } from "@/components/app/PinUnlockDialog";
import { Button } from "@/components/ui/button";

export const SUMMARY_AUTO_LOCK_MS = 20 * 60 * 1000;

export function SummaryStats({
  projectCount,
  totalValue,
  totalExpenses,
}: {
  projectCount: number;
  totalValue: number;
  totalExpenses: number;
}) {
  const { t } = useLanguage();
  const [unlocked, setUnlocked] = useState(false);
  const [open, setOpen] = useState(false);

  // Auto-hide summary totals after 20 minutes without caching the PIN anywhere.
  useEffect(() => {
    if (!unlocked) return undefined;
    const timer = window.setTimeout(() => setUnlocked(false), SUMMARY_AUTO_LOCK_MS);
    return () => window.clearTimeout(timer);
  }, [unlocked]);

  // Clear unlocked state when the tab/application closes.
  useEffect(() => {
    const clearSecrets = () => {
      setUnlocked(false);
      setOpen(false);
    };
    window.addEventListener("pagehide", clearSecrets);
    window.addEventListener("beforeunload", clearSecrets);
    return () => {
      window.removeEventListener("pagehide", clearSecrets);
      window.removeEventListener("beforeunload", clearSecrets);
    };
  }, []);

  const netProfit = totalValue - totalExpenses;

  const cards = (
    <div className={`grid grid-cols-2 gap-3 lg:grid-cols-4 ${unlocked ? "" : "pointer-events-none select-none blur-md transition-all duration-300"}`}>
      <Stat label={t("Total Projects")} value={unlocked ? String(projectCount) : "••••"} />
      <Stat label={t("Total Project Value")} value={unlocked ? <Money value={totalValue} /> : "••••••"} />
      <Stat label={t("Total Expenses")} value={unlocked ? <Money value={totalExpenses} /> : "••••••"} />
      <Stat
        label={t("Total Profit")}
        value={unlocked ? <Money value={netProfit} /> : "••••••"}
        tone={unlocked ? (netProfit < 0 ? "neg" : "pos") : undefined}
      />
    </div>
  );

  if (unlocked) {
    return (
      <div className="space-y-2.5">
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setUnlocked(false)}
            className="h-9 gap-1.5 bg-card shadow-none"
          >
            <EyeOff className="size-4" />
            {t("Hide")}
          </Button>
        </div>
        {cards}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("Tap to unlock")}
        className="relative block w-full cursor-pointer overflow-hidden rounded-3xl border border-border/80 bg-card/30 p-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {cards}
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/90 px-4 py-2 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm">
            <Lock className="size-3.5" />
            {t("Tap to unlock")}
          </span>
        </span>
      </button>

      <PinUnlockDialog
        open={open}
        onOpenChange={setOpen}
        onVerified={() => setUnlocked(true)}
      />
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "pos" | "neg" | undefined }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-4">
      <p className="text-xs font-light uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 truncate text-lg sm:text-2xl ${tone === "neg" ? "text-destructive" : tone === "pos" ? "text-primary" : ""}`}>{value}</p>
    </div>
  );
}
