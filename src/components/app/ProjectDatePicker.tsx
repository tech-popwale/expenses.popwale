import { useLanguage } from "@/lib/language";
import { useState } from "react";
import { format } from "date-fns";
import { gu } from "date-fns/locale/gu";
import { CalendarIcon, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { changeProjectDate, changeProjectTime, projectDate } from "@/lib/project-date";

export function ProjectDatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t, language, locale } = useLanguage();
  const [open, setOpen] = useState(false);
  const date = projectDate(value);
  const displayDateTime = date
    ? language === "gu"
      ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(date)
      : format(date, "dd MMM yyyy · h:mm a")
    : t("Choose date & time");
  const displayFullDate = date
    ? language === "gu"
      ? new Intl.DateTimeFormat(locale, { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(date)
      : format(date, "EEEE, dd MMMM yyyy")
    : t("Choose a date");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id="project_timestamp" type="button" variant="outline" className="h-11 w-full justify-between gap-2 px-4 font-light" aria-label={t("Project Date & Time")} aria-required="true">
          <span className="min-w-0 truncate">{displayDateTime}</span>
          <CalendarIcon className="size-4 shrink-0 text-primary" />
        </Button>
      </PopoverTrigger>
        <PopoverContent align="start" className="pointer-events-auto w-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-3xl p-0 shadow-none" aria-label={t("Choose project date and time")}>
        <div className="border-b border-border px-5 py-4">
          <p className="text-base">{t("Project date & time")}</p>
          <p className="mt-1 text-sm font-light text-muted-foreground">{displayFullDate}</p>
        </div>
        <Calendar mode="single" required selected={date} {...(date ? { defaultMonth: date } : {})} {...(language === "gu" ? { locale: gu } : {})} onSelect={(day) => { onChange(changeProjectDate(value, day)); setOpen(false); }} captionLayout="dropdown" startMonth={new Date(2000, 0)} endMonth={new Date(2100, 11)} autoFocus className="pointer-events-auto bg-card p-4 [--cell-size:2.25rem] sm:[--cell-size:2.5rem]" classNames={{ dropdown_root: "relative rounded-full border border-input focus-within:ring-1 focus-within:ring-ring", caption_label: "flex h-9 items-center gap-1 rounded-full px-3 text-sm", today: "rounded-full bg-accent text-accent-foreground" }} />
        <div className="space-y-4 border-t border-border px-5 py-4">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="project-time" className="flex items-center gap-2"><Clock3 className="size-4 text-muted-foreground" /> {t("Time")}</Label>
            <Input id="project-time" type="time" required value={date ? format(date, "HH:mm") : ""} onChange={(event) => onChange(changeProjectTime(value, event.target.value))} className="h-11 w-36" />
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="h-10 flex-1 bg-card shadow-none" onClick={() => { onChange(changeProjectDate(value, new Date())); setOpen(false); }}>{t("Today")}</Button>
            <Button type="button" className="h-10 flex-1" onClick={() => setOpen(false)}>{t("Done")}</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}