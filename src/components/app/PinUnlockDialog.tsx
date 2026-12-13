import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/language";
import { SummaryPinNotConfiguredError, verifySummaryPin } from "@/lib/summary-pin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Shared numeric-keypad password dialog used to unlock summary totals and completed projects. */
export function PinUnlockDialog({
  open,
  onOpenChange,
  onVerified,
  description,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerified: () => void;
  description?: string;
}) {
  const { t } = useLanguage();
  const [pin, setPin] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!shaking) return undefined;
    const timer = window.setTimeout(() => setShaking(false), 500);
    return () => window.clearTimeout(timer);
  }, [shaking]);

  // Ensure no prior PIN or error state remains whenever the dialog opens or closes.
  useEffect(() => {
    setPin("");
    setErrorMsg(null);
    setShaking(false);
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (verifying || !pin.trim()) return;
    setVerifying(true);
    setErrorMsg(null);
    try {
      const ok = await verifySummaryPin(pin.trim());
      if (ok) {
        setPin("");
        onOpenChange(false);
        onVerified();
      } else {
        setErrorMsg(t("Wrong password"));
        setShaking(true);
        setPin("");
        inputRef.current?.focus();
      }
    } catch (error) {
      const msg =
        error instanceof SummaryPinNotConfiguredError
          ? t("The dashboard password is not set up on this site yet.")
          : t("Unable to verify password. Please try again.");
      setErrorMsg(msg);
      setShaking(true);
      setPin("");
      toast.error(msg);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (verifying) return;
        if (!next) {
          setPin("");
          setErrorMsg(null);
          setShaking(false);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        data-dialog-shaking={shaking ? "true" : "false"}
        className={`sm:max-w-sm ${shaking ? "border-destructive ring-2 ring-destructive/40" : ""}`}
      >
        <div className={shaking ? "animate-shake space-y-4" : "space-y-4"}>
          <DialogHeader>
            <DialogTitle>{t("Enter password")}</DialogTitle>
            <DialogDescription>{description ?? t("Enter PIN to view totals")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} autoComplete="off" className="space-y-4">
            <div className="space-y-2">
              <Input
                ref={inputRef}
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                autoFocus
                autoComplete="one-time-code"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder={t("Enter password")}
                aria-label={t("Enter password")}
                disabled={verifying}
                className={`pin-input h-11 text-center tracking-widest ${errorMsg ? "border-destructive focus-visible:ring-destructive" : ""}`}
              />
              {errorMsg && (
                <p role="alert" className="text-center text-sm text-destructive">
                  {errorMsg}
                </p>
              )}
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                disabled={verifying}
                onClick={() => {
                  setPin("");
                  setErrorMsg(null);
                  onOpenChange(false);
                }}
                className="h-11"
              >
                {t("Cancel")}
              </Button>
              <Button type="submit" disabled={verifying || !pin.trim()} className="h-11">
                {verifying && <Loader2 className="size-4 animate-spin" />}
                {verifying ? t("Verifying…") : t("Unlock")}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
