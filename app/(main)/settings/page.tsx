import type { Metadata } from "next";
import { AccountCard } from "@/components/settings/account-card";
import { PasswordForm } from "@/components/settings/password-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your GameList profile and account.",
};

export default async function SettingsPage() {
  const user = await requireUser();
  const joinedAt = user.createdAt
    ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(user.createdAt))
    : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="max-w-2xl">
        <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.2em] uppercase">
          Account
        </p>
        <h1 className="font-heading mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
          Settings
        </h1>
        <p className="text-muted-foreground mt-3 text-sm leading-6">
          Keep your public profile recognizable, and your account secure.
        </p>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <ProfileForm
          user={{
            name: user.name,
            username: user.username ?? "",
            bio: user.bio ?? null,
            image: user.image ?? null,
          }}
        />

        <div className="space-y-4">
          <PasswordForm />
          <AccountCard email={user.email} joinedAt={joinedAt} />
        </div>
      </div>
    </div>
  );
}
