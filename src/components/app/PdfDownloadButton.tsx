import { useEffect, useRef, useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLanguage } from "@/lib/language";
import type { Project } from "@/lib/projects";

export function PdfDownloadButton({ project, iconOnly = false, className }: { project: Project; iconOnly?: boolean; className?: string }) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const module = useRef<typeof import("@/lib/project-pdf") | null>(null);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setBlob(null); setFailed(false);
    void import("@/lib/project-pdf").then(m => { module.current = m; return m.createProjectPdf(project, language); }).then(result => {
      if (!cancelled) setBlob(result);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [open, project, language, retry]);
  const save = async () => {
    if (!blob || saving || !module.current) return;
    setSaving(true);
    try {
      const { deliverReport, reportFilename } = module.current;
      await deliverReport(blob, reportFilename(project)); setOpen(false);
    } catch { toast.error(t("Could not download PDF. Please try again.")); }
    finally { setSaving(false); }
  };
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <Button type="button" variant="outline" size={iconOnly ? "icon" : "default"} aria-label={t("Download PDF")} title={t("Download PDF")} className={className}>
        <FileDown className="size-3.5 shrink-0" />{!iconOnly && <span className="truncate">PDF</span>}
      </Button>
    </DialogTrigger>
    <DialogContent className="max-w-sm rounded-3xl bg-card shadow-none sm:rounded-3xl">
      <DialogHeader>
        <DialogTitle>{t("Download PDF")}</DialogTitle>
        <DialogDescription>{t("Expenses, profit and chart. No branding.")}</DialogDescription>
      </DialogHeader>
      <p role="status" className="flex items-center gap-2 py-3 text-sm font-light">
        {!blob && !failed && <Loader2 className="size-4 animate-spin" />}
        {t(failed ? "Could not prepare PDF. Please try again." : blob ? "Your report is ready." : "Preparing report…")}
      </p>
      <DialogFooter>
        {failed ? <Button onClick={() => setRetry(v => v + 1)} className="h-11">{t("Try again")}</Button> :
          <Button disabled={!blob || saving} onClick={() => void save()} className="h-11"><FileDown className="size-4" />{t("Download PDF")}</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}