import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PdfDownloadButton } from "@/components/app/PdfDownloadButton";
import type { Project } from "@/lib/projects";

const mocks = vi.hoisted(() => ({ create: vi.fn(), deliver: vi.fn() }));
vi.mock("@/lib/project-pdf", () => ({ createProjectPdf: mocks.create, deliverReport: mocks.deliver, reportFilename: () => "test-expenses.pdf" }));
const project = { id: "test", project_name: "Test", expenses: [] } as unknown as Project;
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); mocks.create.mockResolvedValue(new Blob(["pdf"], { type: "application/pdf" })); mocks.deliver.mockResolvedValue(undefined); });

describe("PDF download control", () => {
  it("prepares on demand and downloads only after the ready click", async () => {
    render(<PdfDownloadButton project={project} />);
    expect(mocks.create).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Download PDF" }));
    await screen.findByText("Your report is ready.");
    expect(mocks.deliver).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Download PDF" }));
    await waitFor(() => expect(mocks.deliver).toHaveBeenCalledWith(expect.any(Blob), "test-expenses.pdf"));
  });
  it("shows a retry control when preparation fails", async () => {
    mocks.create.mockRejectedValueOnce(new Error("font failed"));
    render(<PdfDownloadButton project={project} />);
    fireEvent.click(screen.getByRole("button", { name: "Download PDF" }));
    await screen.findByText("Could not prepare PDF. Please try again.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText("Your report is ready.");
    expect(mocks.create).toHaveBeenCalledTimes(2);
  });
});