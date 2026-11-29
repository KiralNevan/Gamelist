"use server";

import { revalidatePath } from "next/cache";
import { requireUserForAction } from "@/lib/auth-guard";
import { AppError, toActionResult } from "@/lib/errors";
import * as libraryService from "@/lib/services/library";
import { libraryEntryIdSchema, saveLibraryEntrySchema } from "@/lib/validations/library";

function fieldErrors(error: { flatten: () => { fieldErrors: unknown } }) {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

function usernameOf(user: { username?: string | null }) {
  if (!user.username) {
    throw new AppError("INTERNAL_ERROR", "Profile is incomplete.");
  }

  return user.username;
}

function revalidateLibraryPaths(username: string, gameSlug: string) {
  revalidatePath("/library");
  revalidatePath(`/games/${gameSlug}`);
  revalidatePath(`/users/${username}`);
}

export async function saveLibraryEntry(input: unknown) {
  return toActionResult(async () => {
    const user = await requireUserForAction();
    const parsed = saveLibraryEntrySchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Please check the form.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }

    const entry = await libraryService.upsertLibraryEntry(user.id, parsed.data);

    revalidateLibraryPaths(usernameOf(user), entry.game.slug);

    return entry;
  });
}

export async function deleteLibraryEntry(entryId: unknown) {
  return toActionResult(async () => {
    const user = await requireUserForAction();
    const parsed = libraryEntryIdSchema.safeParse(entryId);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid library entry.");
    }

    const result = await libraryService.deleteLibraryEntry(user.id, parsed.data);

    revalidateLibraryPaths(usernameOf(user), result.gameSlug);

    return result;
  });
}

export async function toggleFavorite(entryId: unknown) {
  return toActionResult(async () => {
    const user = await requireUserForAction();
    const parsed = libraryEntryIdSchema.safeParse(entryId);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid library entry.");
    }

    const entry = await libraryService.toggleFavorite(user.id, parsed.data);

    revalidateLibraryPaths(usernameOf(user), entry.game.slug);

    return entry;
  });
}
