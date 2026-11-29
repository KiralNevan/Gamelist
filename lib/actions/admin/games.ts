"use server";

import { revalidatePath } from "next/cache";
import { requireAdminForAction } from "@/lib/auth-guard";
import { AppError, toActionResult } from "@/lib/errors";
import { assertRateLimit } from "@/lib/rate-limit";
import * as adminGames from "@/lib/services/admin/games";
import {
  adminGameHideSchema,
  adminGameRefreshSchema,
  adminGameUpdateActionSchema,
  adminRawgImportSchema,
  adminRawgSearchSchema,
} from "@/lib/validations/admin";

function fieldErrors(error: { flatten: () => { fieldErrors: unknown } }) {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

function revalidateGamePaths(slug: string, id: string) {
  revalidatePath("/");
  revalidatePath("/games");
  revalidatePath(`/games/${slug}`);
  revalidatePath("/admin/games");
  revalidatePath(`/admin/games/${id}`);
}

export async function searchAdminRawgGames(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminRawgSearchSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid search.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }

    assertRateLimit(`admin:rawg:search:${admin.id}`, 10, 60_000);

    return adminGames.searchRawgGames(parsed.data.query);
  });
}

export async function importAdminRawgGame(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminRawgImportSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid RAWG game.");
    }

    assertRateLimit(`admin:rawg:import:${admin.id}`, 10, 60_000);

    const game = await adminGames.importRawgGame(admin.id, parsed.data.rawgId);
    revalidateGamePaths(game.slug, game.id);

    return game;
  });
}

export async function updateAdminGame(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminGameUpdateActionSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid game data.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }

    const { gameId, ...data } = parsed.data;
    const game = await adminGames.updateAdminGame(admin.id, gameId, data);
    revalidateGamePaths(game.slug, game.id);

    return game;
  });
}

export async function hideAdminGame(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminGameHideSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid hide request.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }

    const game = await adminGames.setAdminGameHidden(
      admin.id,
      parsed.data.gameId,
      true,
      parsed.data.reason,
    );
    revalidateGamePaths(game.slug, game.id);

    return game;
  });
}

export async function unhideAdminGame(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminGameRefreshSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid game.");
    }

    const game = await adminGames.setAdminGameHidden(admin.id, parsed.data.gameId, false);
    revalidateGamePaths(game.slug, game.id);

    return game;
  });
}

export async function refreshAdminGame(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminGameRefreshSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid game.");
    }

    assertRateLimit(`admin:rawg:refresh:${admin.id}`, 10, 60_000);

    const game = await adminGames.refreshGameFromRawg(admin.id, parsed.data.gameId);
    revalidateGamePaths(game.slug, game.id);

    return game;
  });
}
