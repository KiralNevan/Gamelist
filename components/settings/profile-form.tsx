"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Save } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { profileSchema } from "@/lib/validations/profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type FieldErrors = Record<string, string[] | undefined>;

function initials(name: string, username: string) {
  const source = (name || username).trim();
  return source.slice(0, 2).toUpperCase() || "GL";
}

export function ProfileForm({
  user,
}: {
  user: {
    name: string;
    username: string;
    bio: string | null;
    image: string | null;
  };
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const parsed = profileSchema.safeParse({ name, username, bio });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      return;
    }

    setLoading(true);
    const { error: authError } = await authClient.updateUser(parsed.data);

    if (authError) {
      const message = authError.message?.toLowerCase() ?? "";
      setError(
        message.includes("exist") || message.includes("unique")
          ? "That username is already in use."
          : "Could not save your profile. Check your details and try again.",
      );
      setLoading(false);
      return;
    }

    setSuccess("Profile saved.");
    setLoading(false);
    router.refresh();
  }

  return (
    <Card className="border-border/70 bg-card/60">
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>How you appear on your public profile and reviews.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6 flex items-center gap-3">
          <Avatar className="border-border/70 size-11 border">
            {user.image ? <AvatarImage src={user.image} alt="" /> : null}
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {initials(name, username)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{name || user.name}</p>
            <p className="text-muted-foreground truncate text-xs">@{username || user.username}</p>
          </div>
        </div>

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
            className="border-primary/25 bg-primary/5 text-foreground mb-4 rounded-xl border px-4 py-3 text-sm"
          >
            {success}
          </div>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <label htmlFor="settings-name" className="text-sm font-medium">
              Display name
            </label>
            <Input
              id="settings-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              className="h-10"
            />
            {fieldErrors.name?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="settings-username" className="text-sm font-medium">
              Username
            </label>
            <Input
              id="settings-username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              className="h-10"
            />
            <p className="text-muted-foreground text-xs">
              3–30 characters. Lowercase letters, numbers, or underscores.
            </p>
            {fieldErrors.username?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.username[0]}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="settings-bio" className="text-sm font-medium">
              Bio
            </label>
            <Textarea
              id="settings-bio"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="A few words about the games you love."
              className="min-h-24 resize-y"
              maxLength={500}
            />
            <p className="text-muted-foreground text-xs">Public · {bio.length}/500</p>
            {fieldErrors.bio?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.bio[0]}</p>
            ) : null}
          </div>

          <Button type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" /> : <Save />}
            Save profile
          </Button>
        </form>
      </CardContent>
      <CardFooter className="border-border/60 text-muted-foreground border-t pt-4 text-xs">
        Private library notes are separate and never appear here.
      </CardFooter>
    </Card>
  );
}
