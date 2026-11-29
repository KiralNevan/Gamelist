import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return session?.user ?? null;
});

function isBanned(user: { banned?: boolean | null } | null) {
  return user?.banned === true;
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user || isBanned(user)) {
    redirect("/login");
  }

  return user;
}

export async function requireAdmin() {
  const user = await requireUser();

  if (user.role !== "admin") {
    notFound();
  }

  return user;
}

export async function requireUserForAction() {
  const user = await getCurrentUser();

  if (!user || isBanned(user)) {
    throw new AppError("UNAUTHENTICATED", "Please sign in.");
  }

  return user;
}

export async function requireAdminForAction() {
  const user = await requireUserForAction();

  if (user.role !== "admin") {
    // Generic not-found; do not reveal the admin surface.
    throw new AppError("NOT_FOUND", "Not found.");
  }

  return user;
}
