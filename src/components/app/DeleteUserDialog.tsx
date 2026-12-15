import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { deleteUserAccount, type ManagedUser } from "@/lib/user-management";
import { broadcastRoleChange } from "@/lib/role-realtime";
import { useLanguage } from "@/lib/language";

export function DeleteUserDialog({ user, disabled, onPendingChange }: { user: ManagedUser; disabled: boolean; onPendingChange: (pending: boolean) => void }) {
  const { t, errorText } = useLanguage();
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: () => deleteUserAccount(user.id),
    retry: false,
    onSuccess: async () => {
      setOpen(false);
      toast.success(t("Account permanently deleted"));
      qc.removeQueries({ queryKey: ["access", user.id] });
      await Promise.allSettled([broadcastRoleChange(user.id), qc.invalidateQueries({ queryKey: ["users"] })]);
      await Promise.allSettled([router.invalidate()]);
    },
    onError: (error) => { toast.error(errorText(error.message)); },
  });
  useEffect(() => { onPendingChange(mutation.isPending); }, [mutation.isPending, onPendingChange]);
  return <AlertDialog open={open} onOpenChange={(value) => { if (!mutation.isPending) setOpen(value); }}>
    <AlertDialogTrigger asChild><Button variant="outline" className="h-11 w-28 text-destructive" disabled={disabled || mutation.isPending} aria-label={t("Delete account for {email}", { email: user.email || user.full_name || t("Unnamed account") })}><Trash2 className="size-4" />{t("Delete")}</Button></AlertDialogTrigger>
    <AlertDialogContent className="w-[calc(100%-2rem)] rounded-3xl bg-card shadow-none sm:rounded-3xl">
      <AlertDialogHeader><AlertDialogTitle>{t("Permanently delete this account?")}</AlertDialogTitle><AlertDialogDescription className="space-y-3"><span className="block break-all">{user.email || user.full_name || t("Unnamed account")}</span><span className="block">{t("This permanently deletes the sign-in account, profile, role, projects and expenses. Their existing credentials will no longer work. This cannot be undone.")}</span></AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>{t("Cancel")}</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={mutation.isPending} onClick={(event) => { event.preventDefault(); if (!mutation.isPending) mutation.mutate(); }}>{mutation.isPending && <Loader2 className="size-4 animate-spin" />}{mutation.isPending ? t("Deleting…") : t("Delete permanently")}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}