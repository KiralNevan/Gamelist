"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { registerSchema } from "@/lib/validations/auth";
import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

type FieldErrors = Record<string, string[] | undefined>;

export function RegisterForm({
  next,
  googleEnabled,
  oauthError,
}: {
  next: string;
  googleEnabled: boolean;
  oauthError: string | null;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(oauthError);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const loginHref = next !== "/" ? `/login?next=${encodeURIComponent(next)}` : "/login";

  function clearErrors() {
    setError(null);
    setFieldErrors({});
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearErrors();

    const parsed = registerSchema.safeParse({
      name,
      username,
      email,
      password,
    });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      return;
    }

    if (password !== confirm) {
      setFieldErrors({ confirm: ["Passwords do not match."] });
      return;
    }

    setLoading(true);
    const { error: authError } = await authClient.signUp.email({
      ...parsed.data,
      callbackURL: next,
    });

    if (authError) {
      const message = authError.message?.toLowerCase() ?? "";
      setError(
        message.includes("exist")
          ? "That email or username is already in use."
          : "We could not create your account. Check your details and try again.",
      );
      setLoading(false);
      return;
    }

    const session = await authClient.getSession();

    if (session.data?.user) {
      router.push(next);
    } else {
      router.push(loginHref);
    }
    router.refresh();
  }

  async function handleGoogle() {
    setError(null);
    setGoogleLoading(true);

    const { error: authError } = await authClient.signIn.social({
      provider: "google",
      callbackURL: next,
    });

    if (authError) {
      setError("Google sign-up could not be completed. Please try again.");
      setGoogleLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-semibold tracking-[-0.04em]">
          Create your account
        </h1>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          Start with the games you already own.
        </p>
      </div>

      {next !== "/" ? (
        <div className="border-primary/20 bg-primary/5 text-muted-foreground mb-5 rounded-xl border px-4 py-3 text-sm leading-6">
          Create an account to continue. You will return to the page you came from.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive mb-5 rounded-xl border px-4 py-3 text-sm leading-6"
        >
          {error}
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium">
            Display name
          </label>
          <Input
            id="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            placeholder="Raka Pratama"
            className="h-10"
            autoFocus
          />
          {fieldErrors.name?.[0] ? (
            <p className="text-destructive text-xs">{fieldErrors.name[0]}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="username" className="text-sm font-medium">
            Username
          </label>
          <Input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            placeholder="raka_plays"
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
          <label htmlFor="register-email" className="text-sm font-medium">
            Email
          </label>
          <Input
            id="register-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
            className="h-10"
          />
          {fieldErrors.email?.[0] ? (
            <p className="text-destructive text-xs">{fieldErrors.email[0]}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="register-password" className="text-sm font-medium">
            Password
          </label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="At least 10 characters"
              className="h-10 pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground absolute top-1/2 right-1 -translate-y-1/2"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </Button>
          </div>
          {fieldErrors.password?.[0] ? (
            <p className="text-destructive text-xs">{fieldErrors.password[0]}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="confirm" className="text-sm font-medium">
            Confirm password
          </label>
          <Input
            id="confirm"
            type={showPassword ? "text" : "password"}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            autoComplete="new-password"
            placeholder="Repeat your password"
            className="h-10"
          />
          {fieldErrors.confirm?.[0] ? (
            <p className="text-destructive text-xs">{fieldErrors.confirm[0]}</p>
          ) : null}
        </div>

        <Button type="submit" className="h-10 w-full" disabled={loading}>
          {loading ? <LoaderCircle className="animate-spin" /> : null}
          Create account
        </Button>
      </form>

      {googleEnabled ? (
        <>
          <div className="my-6 flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-muted-foreground text-[0.68rem] tracking-[0.16em] uppercase">
              or
            </span>
            <Separator className="flex-1" />
          </div>
          <GoogleButton
            loading={googleLoading}
            disabled={loading}
            onClick={() => void handleGoogle()}
          />
          <p className="text-muted-foreground mt-3 text-center text-xs leading-5">
            Google accounts get a generated username you can change later.
          </p>
        </>
      ) : null}

      <p className="text-muted-foreground mt-6 text-center text-sm">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="text-foreground decoration-border hover:text-primary font-medium underline underline-offset-4 transition-colors"
        >
          Log in
        </Link>
      </p>

      <p className="text-muted-foreground mt-6 text-center text-xs leading-5">
        By continuing, you agree to this demo project&apos;s terms. No email verification or
        password reset in the MVP.
      </p>
    </div>
  );
}
