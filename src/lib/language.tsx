import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGUAGE_STORAGE_KEY, gujarati, translate, validLanguage, type Language } from "./translations";

type Translator = (text: string, values?: Record<string, string | number>) => string;
const english: Translator = (text, values) => translate("en", text, values);
const LanguageContext = createContext({ language: "en" as Language, locale: "en-IN", t: english, errorText: english, setLanguage: (_language: Language) => {} });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, updateLanguage] = useState<Language>("en");
  useEffect(() => {
    try { updateLanguage(validLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY))); } catch { /* Storage restrictions never block the app. */ }
    const sync = (event: StorageEvent) => { if (event.key === LANGUAGE_STORAGE_KEY) updateLanguage(validLanguage(event.newValue)); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const setLanguage = useCallback((value: Language) => {
    updateLanguage(value);
    try { localStorage.setItem(LANGUAGE_STORAGE_KEY, value); } catch { /* Still switch for this visit. */ }
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const value = useMemo(() => {
    const t: Translator = (text, values) => translate(language, text, values);
    const errorText: Translator = (text) => {
      if (language === "en" || gujarati[text]) return t(text);
      if (/password.*(least|short|characters)/i.test(text)) return "પાસવર્ડ ઓછામાં ઓછા 6 અક્ષરનો હોવો જોઈએ.";
      if (/rate|too many/i.test(text)) return "ઘણા પ્રયાસ થયા છે. થોડી વાર પછી ફરી પ્રયાસ કરો.";
      if (/fetch|network|timeout|aborted/i.test(text)) return "ઇન્ટરનેટ જોડાણ તપાસીને ફરી પ્રયાસ કરો.";
      if (/provider.*not enabled/i.test(text)) return "Googleથી લૉગ ઇન હજી શરૂ થયું નથી. ઈમેલથી લૉગ ઇન કરો.";
      return t("Unable to complete this action. Please try again.");
    };
    return { language, locale: language === "gu" ? "gu-IN" : "en-IN", t, errorText, setLanguage };
  }, [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() { return useContext(LanguageContext); }
export function Text({ children }: { children: string }) { const { t } = useLanguage(); return <>{t(children)}</>; }