import { useLanguage } from "@/lib/language";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function AccessError() {
  const { t, language, locale, errorText } = useLanguage();
  const router = useRouter();
  return <div role="alert" className="mx-auto max-w-sm space-y-4 py-10 text-center">
    <h1 className="text-xl">{t("Unable to check access")}</h1>
    <p className="text-sm font-light text-muted-foreground">{t("Your connection may be unavailable. Please try again.")}</p>
    <Button onClick={() => void router.invalidate()}>{t("Try again")}</Button>
  </div>;
}