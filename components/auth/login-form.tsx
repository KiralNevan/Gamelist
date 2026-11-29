"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export function LoginForm({
  next,
  googleEnabled,
  oauthError,
}: {
  next: string;
  googleEnabled: boolean;
  oauthError: string | null;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(oauthError);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const registerHref = next !== "/" ? `/register?next=${encodeURIComponent(next)}` : "/register";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setLoading(true);
    const { error: authError } = await authClient.signIn.email({
      email: email.trim(),
      password,
      callbackURL: next,
    });

    if (authError) {
      setError("Invalid email or password.");
      setLoading(false);
      return;
    }

    router.push(next);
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
      setError("Google sign-in could not be completed. Please try again.");
      setGoogleLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-semibold tracking-[-0.04em]">Welcome back</h1>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          Sign in to continue to your library.
        </p>
      </div>

      {next !== "/" ? (
        <div className="border-primary/20 bg-primary/5 text-muted-foreground mb-5 rounded-xl border px-4 py-3 text-sm leading-6">
          Sign in to continue. You will return to the page you came from.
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
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10"
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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
        </div>

        <Button type="submit" className="h-10 w-full" disabled={loading}>
          {loading ? <LoaderCircle className="animate-spin" /> : null}
          Log in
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
        </>
      ) : null}

      <p className="text-muted-foreground mt-6 text-center text-sm">
        New to GameList?{" "}
        <Link
          href={registerHref}
          className="text-foreground decoration-border hover:text-primary font-medium underline underline-offset-4 transition-colors"
        >
          Create an account
        </Link>
      </p>

      <p className="text-muted-foreground mt-6 text-center text-xs leading-5">
        Sessions are database-backed and httpOnly. No email verification or password reset in the
        MVP.
      </p>
    </div>
  );
}
