import { useLanguage } from "@/lib/language";
import { REFERENCES } from "@/lib/project-reference";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ReferenceField({ value, remarks, onChange, onRemarksChange }: {
  value: string; remarks: string; onChange: (value: string) => void; onRemarksChange: (value: string) => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="reference">{t("Reference")}</Label>
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id="reference" className="h-11"><SelectValue placeholder={t("Choose reference")} /></SelectTrigger>
          <SelectContent className="rounded-3xl border-border bg-card p-1 shadow-none">
            {REFERENCES.map(option => <SelectItem key={option} value={option} className="min-h-10 cursor-pointer px-4 pr-9 font-light">{t(option)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {value === "Other" && (
        <div className="space-y-1.5">
          <Label htmlFor="reference-remarks">{t("Remarks")} <span className="text-primary">*</span></Label>
          <Textarea id="reference-remarks" required value={remarks} onChange={event => onRemarksChange(event.target.value)} rows={2} placeholder={t("Enter reference details")} />
        </div>
      )}
    </div>
  );
}