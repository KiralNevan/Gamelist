"use server";

import { revalidatePath } from "next/cache";
import { requireUserForAction } from "@/lib/auth-guard";
import { AppError, toActionResult } from "@/lib/errors";
import * as reviewService from "@/lib/services/reviews";
import { createReviewSchema, reviewIdSchema, updateReviewSchema } from "@/lib/validations/reviews";

function fieldErrors(error: { flatten: () => { fieldErrors: unknown } }) {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

function usernameOf(user: { username?: string | null }) {
  if (!user.username) {
    throw new AppError("INTERNAL_ERROR", "Profile is incomplete.");
  }

  return user.username;
}

function revalidateReviewPaths(username: string, gameSlug: string) {
  revalidatePath(`/games/${gameSlug}`);
  revalidatePath(`/users/${username}`);
}

export async function createReview(input: unknown) {
  return toActionResult(async () => {
    const user = await requireUserForAction();
    const parsed = createReviewSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Please check the review.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }

    const review = await reviewService.createReview(user.id, parsed.data);
    revalidateReviewPaths(usernameOf(user), review.game.slug);

    return review;
  });
}

export async function updateReview(reviewId: unknown, input: unknown) {
  return toActionResult(async () => {
    const user = await requireUserForAction();
    const parsedId = reviewIdSchema.safeParse(reviewId);

    if (!parsedId.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid review.");
    }

    const parsed = updateReviewSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Please check the review.", {
        fieldErrors: fieldErrors(parsed.error),
      });
    }

    const review = await reviewService.updateReview(user.id, parsedId.data, parsed.data);
    revalidateReviewPaths(usernameOf(user), review.game.slug);

    return review;
  });
}

export async function deleteReview(reviewId: unknown) {
  return toActionResult(async () => {
    const user = await requireUserForAction();
    const parsedId = reviewIdSchema.safeParse(reviewId);

    if (!parsedId.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid review.");
    }

    const result = await reviewService.deleteReview(user.id, parsedId.data);
    revalidateReviewPaths(usernameOf(user), result.gameSlug);

    return result;
  });
}
