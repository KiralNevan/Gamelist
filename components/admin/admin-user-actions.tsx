"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, LoaderCircle, ShieldCheck, Undo2, UserCog } from "lucide-react";
import { toast } from "sonner";
import { banAdminUser, changeAdminUserRole, unbanAdminUser } from "@/lib/actions/admin/users";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function AdminUserActions({
  user,
  isSelf,
}: {
  user: {
    id: string;
    username: string;
    role: string;
    banned: boolean;
  };
  isSelf: boolean;
}) {
  const router = useRouter();
  const [banOpen, setBanOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [duration, setDuration] = useState("");
  const [role, setRole] = useState(user.role === "admin" ? "user" : "admin");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleBan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const durationDays = duration.trim() === "" ? undefined : Number(duration);
    const result = await banAdminUser({
      userId: user.id,
      reason,
      durationDays,
    });

    if (!result.ok) {
      setError(result.error.message);
      setPending(false);
      return;
    }

    toast.success(`Banned ${user.username}.`);
    setBanOpen(false);
    setPending(false);
    router.refresh();
  }

  async function handleUnban() {
    setPending(true);
    const result = await unbanAdminUser({ userId: user.id });

    if (!result.ok) {
      toast.error(result.error.message);
      setPending(false);
      return;
    }

    toast.success(`Unbanned ${user.username}.`);
    setPending(false);
    router.refresh();
  }

  async function handleRoleChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const result = await changeAdminUserRole({
      userId: user.id,
      role: role as "user" | "admin",
    });

    if (!result.ok) {
      setError(result.error.message);
      setPending(false);
      return;
    }

    toast.success("Role updated.");
    setRoleOpen(false);
    setPending(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {user.banned ? (
        <Button variant="outline" size="sm" onClick={() => void handleUnban()} disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Undo2 />}
          Unban
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setBanOpen(true)}
          disabled={isSelf || pending}
          title={isSelf ? "You cannot ban yourself." : undefined}
        >
          <Ban />
          Ban
        </Button>
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={() => setRoleOpen(true)}
        disabled={isSelf || pending}
        title={isSelf ? "You cannot change your own role." : undefined}
      >
        <UserCog />
        Change role
      </Button>

      <Dialog open={banOpen} onOpenChange={setBanOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ban {user.username}?</DialogTitle>
            <DialogDescription>
              Sessions are revoked immediately. This is audited.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleBan}>
            {error ? (
              <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-3 text-sm">
                {error}
              </div>
            ) : null}
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Reason (required, at least 3 characters)"
              minLength={3}
              maxLength={500}
              required
            />
            <div className="space-y-2">
              <label htmlFor="ban-duration" className="text-sm font-medium">
                Duration in days <span className="text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="ban-duration"
                type="number"
                min={1}
                max={3650}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                placeholder="Permanent"
                className="h-9"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setBanOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={pending || reason.trim().length < 3}
              >
                {pending ? <LoaderCircle className="animate-spin" /> : null}
                Ban user
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change role for {user.username}?</DialogTitle>
            <DialogDescription>
              Role changes are audited. The last active admin cannot be demoted.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleRoleChange}>
            {error ? (
              <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-3 text-sm">
                {error}
              </div>
            ) : null}
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setRoleOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <LoaderCircle className="animate-spin" /> : <ShieldCheck />}
                Save role
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
