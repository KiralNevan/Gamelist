import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth-guard";
import { googleEnabled } from "@/lib/env";
import { safeNextPath } from "@/lib/redirects";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to your GameList library.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(params.next, "/");
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error;
  const oauthError = rawError ? "Google sign-in could not be completed. Please try again." : null;

  const user = await getCurrentUser();
  if (user) {
    redirect(next);
  }

  return <LoginForm next={next} googleEnabled={googleEnabled} oauthError={oauthError} />;
}
