"use server";

import { revalidatePath } from "next/cache";
import { requireAdminForAction } from "@/lib/auth-guard";
import { AppError, toActionResult } from "@/lib/errors";
import * as adminUsers from "@/lib/services/admin/users";
import {
  adminRoleChangeSchema,
  adminUserBanSchema,
  adminUserUnbanSchema,
} from "@/lib/validations/admin";

function fieldErrors(error: { flatten: () => { fieldErrors: unknown } }) {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

function revalidateUserPaths(user: { id: string; username: string }) {
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${user.id}`);
  revalidatePath(`/users/${user.username}`);
}

export async function banAdminUser(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminUserBanSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid ban request.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }

    const user = await adminUsers.banAdminUser(admin.id, parsed.data.userId, {
      reason: parsed.data.reason,
      durationDays: parsed.data.durationDays,
    });
    revalidateUserPaths(user);

    return user;
  });
}

export async function unbanAdminUser(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminUserUnbanSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid user.");
    }

    const user = await adminUsers.unbanAdminUser(admin.id, parsed.data.userId);
    revalidateUserPaths(user);

    return user;
  });
}

export async function changeAdminUserRole(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminRoleChangeSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid role request.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }

    const user = await adminUsers.changeAdminUserRole(
      admin.id,
      parsed.data.userId,
      parsed.data.role,
    );
    revalidateUserPaths(user);

    return user;
  });
}
