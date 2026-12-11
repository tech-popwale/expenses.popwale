import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SUMMARY_AUTO_LOCK_MS, SummaryStats } from "@/components/app/SummaryStats";
import { LanguageProvider } from "@/lib/language";

const verifyMock = vi.fn<(pin: string) => Promise<boolean>>();

vi.mock("@/lib/summary-pin", () => ({
  verifySummaryPin: (pin: string) => verifyMock(pin),
}));

describe("SummaryStats blurry PIN lock", () => {
  beforeEach(() => {
    verifyMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses a numpad input, shakes the dialog on wrong PIN, clears input, reveals totals, and hides on click", async () => {
    verifyMock.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    render(
      <LanguageProvider>
        <SummaryStats projectCount={1} totalValue={50000} totalExpenses={16500} />
      </LanguageProvider>,
    );

    expect(screen.queryByText("50,000.00")).not.toBeInTheDocument();
    const trigger = screen.getByRole("button", { name: "Tap to unlock" });
    expect(trigger).not.toHaveAttribute("data-shaking");

    fireEvent.click(trigger);

    const input = screen.getByPlaceholderText("Enter password") as HTMLInputElement;
    expect(input).toHaveAttribute("type", "tel");
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveAttribute("pattern", "[0-9]*");

    // Non-digits are stripped so only numeric values can be entered.
    fireEvent.change(input, { target: { value: "12ab345" } });
    expect(input.value).toBe("12345");

    fireEvent.click(screen.getByRole("button", { name: "Unlock" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Wrong password");
    });
    expect(screen.getByRole("dialog")).toHaveAttribute("data-dialog-shaking", "true");
    expect(input.value).toBe("");
    expect(screen.queryByText("50,000.00")).not.toBeInTheDocument();

    // Typing a partial value, closing, and tapping to unlock again must not retain the previous value.
    fireEvent.change(input, { target: { value: "99" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(trigger);

    const reopenedInput = screen.getByPlaceholderText("Enter password") as HTMLInputElement;
    expect(reopenedInput.value).toBe("");

    fireEvent.change(reopenedInput, { target: { value: "99090" } });
    fireEvent.click(screen.getByRole("button", { name: "Unlock" }));

    await waitFor(() => {
      expect(screen.getByText("50,000.00")).toBeInTheDocument();
    });
    expect(screen.getByText("16,500.00")).toBeInTheDocument();
    expect(screen.getByText("33,500.00")).toBeInTheDocument();
    expect(verifyMock).toHaveBeenCalledTimes(2);

    // Clicking Hide re-locks and blurs the summary totals again.
    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(screen.queryByText("50,000.00")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tap to unlock" })).toBeInTheDocument();
  });

  it("automatically hides totals after 20 minutes", async () => {
    vi.useFakeTimers();
    verifyMock.mockResolvedValueOnce(true);

    render(
      <LanguageProvider>
        <SummaryStats projectCount={1} totalValue={50000} totalExpenses={16500} />
      </LanguageProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Tap to unlock" }));
    fireEvent.change(screen.getByPlaceholderText("Enter password"), { target: { value: "99090" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Unlock" }));
    });

    expect(screen.getByText("50,000.00")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(SUMMARY_AUTO_LOCK_MS);
    });

    expect(screen.queryByText("50,000.00")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tap to unlock" })).toBeInTheDocument();
  });

  it("uses Parkinsans-Regular.ttf only for the rupee symbol", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
    expect(css).toMatch(/font-family:\s*"Parkinsans";\s*src:\s*url\("\/Parkinsans-Regular\.ttf"\)/);
    expect(css).toMatch(/unicode-range:\s*U\+20B9/);
    expect(css).toMatch(/\.money \.rupee\s*\{[^}]*font-family:\s*"Parkinsans"/s);
  });
});
