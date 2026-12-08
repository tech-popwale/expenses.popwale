import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Input } from "@/components/ui/input";

it("prevents wheel stepping on focused numeric fields without blurring them", () => {
  render(<Input type="number" defaultValue="1250" aria-label="Price" />);
  const input = screen.getByRole("spinbutton", { name: "Price" });
  input.focus();
  const wheel = new WheelEvent("wheel", { deltaY: -100, cancelable: true, bubbles: true });
  fireEvent(input, wheel);
  expect(wheel.defaultPrevented).toBe(true);
  expect(input).toHaveValue(1250);
  expect(input).toHaveFocus();
});