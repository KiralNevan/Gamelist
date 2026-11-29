import "server-only";
import { randomUUID } from "node:crypto";
import { USERNAME_PATTERN } from "@/lib/validations/auth";
import { prisma } from "@/lib/db";

export function isValidUsername(value: string) {
  return USERNAME_PATTERN.test(value);
}

export function slugifyUsername(input: string) {
  const normalized = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);

  if (normalized.length >= 3) {
    return normalized;
  }

  return `${normalized}player`.replace(/^_+/, "").slice(0, 24) || "player";
}

export async function generateUniqueUsername(input: string) {
  const base = slugifyUsername(input);

  for (let attempt = 0; attempt < 50; attempt++) {
    const suffix = attempt === 0 ? "" : `_${attempt + 1}`;
    const candidate = `${base.slice(0, 30 - suffix.length)}${suffix}`;

    if (!isValidUsername(candidate)) {
      continue;
    }

    const existing = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });

    if (!existing) {
      return candidate;
    }
  }

  return `player_${randomUUID().replace(/-/g, "").slice(0, 8)}`;
}
