"use client";

import { useRouter } from "next/navigation";
import { CalendarDays, LogOut, Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export function AccountCard({ email, joinedAt }: { email: string; joinedAt: string | null }) {
  const router = useRouter();

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <Card className="border-border/70 bg-card/60">
      <CardHeader>
        <CardTitle>Account</CardTitle>
        <CardDescription>Your sign-in email is read-only in the MVP.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="account-email" className="text-sm font-medium">
            Email
          </label>
          <div className="relative">
            <Mail className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2" />
            <Input
              id="account-email"
              value={email}
              readOnly
              className="bg-muted/40 text-muted-foreground h-10 pl-9"
            />
          </div>
        </div>

        {joinedAt ? (
          <p className="text-muted-foreground flex items-center gap-2 text-xs">
            <CalendarDays className="size-3.5" />
            Member since {joinedAt}
          </p>
        ) : null}

        <Separator />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground text-xs leading-5">
            Sessions are database-backed and httpOnly.
          </p>
          <Button variant="outline" onClick={() => void handleSignOut()}>
            <LogOut />
            Log out
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
