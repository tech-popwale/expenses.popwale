import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { LanguageSwitcher } from "@/components/app/LanguageSwitcher";
import { CATEGORIES, PROJECT_TYPES } from "@/lib/calc";
import { LanguageProvider, Text, useLanguage } from "@/lib/language";
import { LANGUAGE_STORAGE_KEY, gujarati, translate } from "@/lib/translations";

function Probe() {
  const { language, locale, errorText } = useLanguage();
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="locale">{locale}</span>
      <span data-testid="greeting"><Text>Dashboard</Text></span>
      <span data-testid="err">{errorText("Invalid login credentials")}</span>
    </div>
  );
}

describe("English / Gujarati language switching", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
  });

  it("toggles between English and Gujarati, persists preference, and updates html lang", async () => {
    render(
      <LanguageProvider>
        <LanguageSwitcher />
        <Probe />
      </LanguageProvider>,
    );

    expect(screen.getByTestId("lang")).toHaveTextContent("en");
    expect(screen.getByTestId("locale")).toHaveTextContent("en-IN");
    expect(screen.getByTestId("greeting")).toHaveTextContent("Dashboard");
    expect(document.documentElement.lang).toBe("en");

    fireEvent.click(screen.getByRole("button", { name: "Switch to Gujarati" }));

    expect(screen.getByTestId("lang")).toHaveTextContent("gu");
    expect(screen.getByTestId("locale")).toHaveTextContent("gu-IN");
    expect(screen.getByTestId("greeting")).toHaveTextContent("ડેશબોર્ડ");
    expect(screen.getByTestId("err")).toHaveTextContent("ઈમેલ અથવા પાસવર્ડ ખોટો છે");
    expect(document.documentElement.lang).toBe("gu");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("gu");

    const backBtn = screen.getByRole("button", { name: "Switch to English" });
    await waitFor(() => expect(backBtn).not.toBeDisabled());
    fireEvent.click(backBtn);

    expect(screen.getByTestId("lang")).toHaveTextContent("en");
    expect(screen.getByTestId("greeting")).toHaveTextContent("Dashboard");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en");
  });

  it("translates all expense categories, project types, and interpolated strings", () => {
    for (const c of CATEGORIES) {
      expect(gujarati[c.label]).toBeTruthy();
    }
    for (const pt of PROJECT_TYPES) {
      expect(gujarati[pt.label]).toBeTruthy();
    }
    expect(translate("gu", "Page {page} of {count}", { page: 2, count: 5 })).toBe("પેજ 2 / 5");
    expect(translate("gu", "{start}–{end} of {count} projects", { start: 1, end: 10, count: 25 })).toBe("25 પ્રોજેક્ટમાંથી 1–10");
  });

  it("applies Poppins font only in Gujarati mode", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
    expect(css).toMatch(/--font-sans:\s*"Neue Haas"/);
    expect(css).toMatch(/html\[lang="gu"\]\s*\{[^}]*--font-sans:\s*"Poppins"/s);
  });
});
