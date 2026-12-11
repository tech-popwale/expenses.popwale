import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/language";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();
  return <Button type="button" variant="outline" className="h-10 shrink-0 gap-1.5 bg-card px-3 shadow-none" aria-label={language === "en" ? "Switch to Gujarati" : "Switch to English"} title={language === "en" ? "ગુજરાતી પસંદ કરો" : "Choose English"} onClick={() => setLanguage(language === "en" ? "gu" : "en")}>
    <Languages className="size-4" /><span lang={language === "en" ? "gu" : "en"}>{language === "en" ? "ગુજરાતી" : "English"}</span>
  </Button>;
}