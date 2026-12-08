import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProjectDatePicker } from "@/components/app/ProjectDatePicker";

describe("Project date picker interaction", () => {
  it("opens from the date field and saves a selected date with the existing time", () => {
    const onChange = vi.fn();
    render(<ProjectDatePicker value="2026-12-08T17:58" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Project Date & Time" }));
    const day = screen.getByRole("button", { name: /Tuesday, December 15th, 2026/ });
    fireEvent.click(day);
    expect(onChange).toHaveBeenCalledWith("2026-12-15T17:58");
    expect(screen.queryByRole("dialog", { name: "Choose project date and time" })).not.toBeInTheDocument();
  });
  it("saves the selected time without changing the date", () => {
    const onChange = vi.fn();
    render(<ProjectDatePicker value="2026-12-08T17:58" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Project Date & Time" }));
    fireEvent.change(screen.getByLabelText("Time"), { target: { value: "09:30" } });
    expect(onChange).toHaveBeenCalledWith("2026-12-08T09:30");
  });
});