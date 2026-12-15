import { beforeEach, describe, expect, it, vi } from "vitest";
const { rpc, abortSignal } = vi.hoisted(() => ({ rpc: vi.fn(), abortSignal: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { assignRole, deleteUserAccount, type ManagedUser } from "@/lib/user-management";
const user: ManagedUser = { id: "test-user", email: "test@example.com", full_name: "Test", created_at: "2026-12-11", role: null };

describe("Role assignment", () => {
  beforeEach(() => { rpc.mockReset(); abortSignal.mockReset(); rpc.mockReturnValue({ abortSignal }); abortSignal.mockResolvedValue({ error: null }); });
  it("approves a pending user as admin with a pending expected role", async () => {
    await assignRole(user, "admin");
    expect(rpc).toHaveBeenCalledWith("assign_user_role", { _user_id: "test-user", _role: "admin", _expected_role: "pending" });
  });
  it("revokes admin access by returning the account to pending", async () => {
    await assignRole({ ...user, role: "admin" }, null);
    expect(rpc).toHaveBeenCalledWith("assign_user_role", { _user_id: "test-user", _role: "pending", _expected_role: "admin" });
  });
  it("surfaces conflicts instead of reporting approval", async () => {
    abortSignal.mockResolvedValue({ error: { message: "This role changed. Refresh the list and try again" } });
    await expect(assignRole(user, "admin")).rejects.toThrow("This role changed");
  });
  it("surfaces authorization failures", async () => {
    abortSignal.mockResolvedValue({ error: { message: "Only a superadmin can change roles" } });
    await expect(assignRole(user, "superadmin")).rejects.toThrow("Only a superadmin");
  });
  it("deletes the sign-in account through the protected operation", async () => {
    await deleteUserAccount(user.id);
    expect(rpc).toHaveBeenCalledWith("delete_user_account", { _user_id: "test-user" });
  });
  it.each(["Only a superadmin can delete users", "You cannot delete your own account", "This account was already deleted. Refresh the list"])("does not report success for %s", async (message) => {
    abortSignal.mockResolvedValue({ error: { message } });
    await expect(deleteUserAccount(user.id)).rejects.toThrow(message);
  });
});