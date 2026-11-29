"use server";

import { revalidatePath } from "next/cache";
import { requireAdminForAction } from "@/lib/auth-guard";
import { AppError, toActionResult } from "@/lib/errors";
import * as adminReviews from "@/lib/services/admin/reviews";
import {
  adminReviewDeleteSchema,
  adminReviewIdSchema,
  adminReviewReasonSchema,
} from "@/lib/validations/admin";

function revalidateReviewPaths(gameSlug: string, authorUsername: string) {
  revalidatePath(`/games/${gameSlug}`);
  revalidatePath(`/users/${authorUsername}`);
  revalidatePath("/admin/reviews");
}

export async function hideAdminReview(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminReviewReasonSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid moderation request.");
    }

    const result = await adminReviews.hideAdminReview(
      admin.id,
      parsed.data.reviewId,
      parsed.data.reason,
    );
    revalidateReviewPaths(result.gameSlug, result.authorUsername);

    return result;
  });
}

export async function unhideAdminReview(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminReviewIdSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid review.");
    }

    const result = await adminReviews.unhideAdminReview(admin.id, parsed.data.reviewId);
    revalidateReviewPaths(result.gameSlug, result.authorUsername);

    return result;
  });
}

export async function deleteAdminReview(input: unknown) {
  return toActionResult(async () => {
    const admin = await requireAdminForAction();
    const parsed = adminReviewDeleteSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", "Invalid review.");
    }

    const result = await adminReviews.deleteAdminReview(admin.id, parsed.data.reviewId);
    revalidateReviewPaths(result.gameSlug, result.authorUsername);

    return result;
  });
}
