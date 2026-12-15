import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { remove, invalidate, success, error, broadcast } = vi.hoisted(() => ({ remove: vi.fn(), invalidate: vi.fn(), success: vi.fn(), error: vi.fn(), broadcast: vi.fn() }));
vi.mock("@/lib/user-management", () => ({ deleteUserAccount: remove }));
vi.mock("@tanstack/react-router", () => ({ useRouter: () => ({ invalidate }) }));
vi.mock("@/lib/role-realtime", () => ({ broadcastRoleChange: broadcast }));
vi.mock("sonner", () => ({ toast: { success, error } }));
import { DeleteUserDialog } from "@/components/app/DeleteUserDialog";

function mount(disabled = false) {
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const refresh = vi.spyOn(qc, "invalidateQueries");
  render(<QueryClientProvider client={qc}><DeleteUserDialog user={{ id: "target-user", email: "person@example.com", full_name: "Person", role: "admin", created_at: "2026-12-15" }} disabled={disabled} onPendingChange={vi.fn()} /></QueryClientProvider>);
  return refresh;
}
describe("Permanent account deletion confirmation", () => {
  beforeEach(() => { vi.clearAllMocks(); remove.mockResolvedValue(undefined); invalidate.mockResolvedValue(undefined); broadcast.mockResolvedValue(undefined); });
  afterEach(cleanup);
  it("requires confirmation and Cancel makes no deletion request", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Delete account for person@example.com" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(remove).not.toHaveBeenCalled();
  });
  it("confirms the exact account and refreshes the users list on success", async () => {
    const refresh = mount();
    fireEvent.click(screen.getByRole("button", { name: "Delete account for person@example.com" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete permanently" }));
    await waitFor(() => expect(success).toHaveBeenCalledWith("Account permanently deleted"));
    expect(remove).toHaveBeenCalledExactlyOnceWith("target-user");
    expect(refresh).toHaveBeenCalledWith({ queryKey: ["users"] });
    expect(broadcast).toHaveBeenCalledWith("target-user");
  });
  it("blocks repeated confirmation and cancellation while deletion is pending", async () => {
    let finish!: () => void;
    remove.mockImplementation(() => new Promise<void>((resolve) => { finish = resolve; }));
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Delete account for person@example.com" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete permanently" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled());
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Deleting…" }));
    expect(remove).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(success).toHaveBeenCalled());
  });
  it("keeps confirmation open on failure without claiming the account was deleted", async () => {
    remove.mockRejectedValue(new Error("Only a superadmin can delete users"));
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Delete account for person@example.com" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete permanently" }));
    await waitFor(() => expect(error).toHaveBeenCalledWith("Only a superadmin can delete users"));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(success).not.toHaveBeenCalled();
  });
  it("disables deletion while another account change is being saved", () => {
    mount(true);
    expect(screen.getByRole("button", { name: "Delete account for person@example.com" })).toBeDisabled();
  });
});