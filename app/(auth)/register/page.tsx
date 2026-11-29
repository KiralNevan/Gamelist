import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentUser } from "@/lib/auth-guard";
import { googleEnabled } from "@/lib/env";
import { safeNextPath } from "@/lib/redirects";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a GameList account and start tracking your games.",
};

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const params = await searchParams;
  const next = safeNextPath(params.next, "/");
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error;
  const oauthError = rawError ? "Google sign-up could not be completed. Please try again." : null;

  const user = await getCurrentUser();
  if (user) {
    redirect(next);
  }

  return <RegisterForm next={next} googleEnabled={googleEnabled} oauthError={oauthError} />;
}
