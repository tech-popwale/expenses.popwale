import { useEffect, useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/language";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (!switching) return;
    const id = window.setTimeout(() => setSwitching(false), 220);
    return () => window.clearTimeout(id);
  }, [switching]);

  return (
    <Button
      type="button"
      variant="outline"
      disabled={switching}
      className="h-10 shrink-0 gap-1.5 border-blue-500/30 bg-blue-500/10 px-3 text-blue-600 shadow-none hover:bg-blue-500/20 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
      aria-label={language === "en" ? "Switch to Gujarati" : "Switch to English"}
      title={language === "en" ? "ગુજરાતી પસંદ કરો" : "Choose English"}
      onClick={() => {
        if (switching) return;
        setSwitching(true);
        setLanguage(language === "en" ? "gu" : "en");
      }}
    >
      {switching ? <Loader2 className="size-4 animate-spin" /> : <Languages className="size-4" />}
      <span lang={language === "en" ? "gu" : "en"}>{language === "en" ? "ગુજરાતી" : "English"}</span>
    </Button>
  );
}