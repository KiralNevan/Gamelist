"use client";

import { useState } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { passwordChangeSchema } from "@/lib/validations/profile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type FieldErrors = Record<string, string[] | undefined>;

export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const parsed = passwordChangeSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      return;
    }

    setLoading(true);
    const { error: authError } = await authClient.changePassword({
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
      revokeOtherSessions: true,
    });

    if (authError) {
      setError(
        authError.message?.toLowerCase().includes("password")
          ? "Your current password is incorrect."
          : "Could not update your password. Please try again.",
      );
      setLoading(false);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setSuccess("Password updated. Other sessions were signed out.");
    setLoading(false);
  }

  return (
    <Card className="border-border/70 bg-card/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="text-primary size-4" />
          Password
        </CardTitle>
        <CardDescription>
          Use at least 10 characters. Other sessions will be revoked.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/10 text-destructive mb-4 rounded-xl border px-4 py-3 text-sm"
          >
            {error}
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="border-primary/25 bg-primary/5 mb-4 rounded-xl border px-4 py-3 text-sm"
          >
            {success}
          </div>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <label htmlFor="current-password" className="text-sm font-medium">
              Current password
            </label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="h-10"
            />
            {fieldErrors.currentPassword?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.currentPassword[0]}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="new-password" className="text-sm font-medium">
              New password
            </label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="h-10"
            />
            {fieldErrors.newPassword?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.newPassword[0]}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="confirm-new-password" className="text-sm font-medium">
              Confirm new password
            </label>
            <Input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="h-10"
            />
            {fieldErrors.confirmPassword?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.confirmPassword[0]}</p>
            ) : null}
          </div>

          <Button type="submit" variant="outline" disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" /> : null}
            Update password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
