import { z } from "zod";

export const reviewIdSchema = z.string().trim().min(1, "Review is required.");

const reviewTitleSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().trim().max(120).nullable().optional(),
);

const reviewBodySchema = z
  .string()
  .trim()
  .min(20, "Review must be at least 20 characters.")
  .max(5000, "Review must be at most 5000 characters.");

export const createReviewSchema = z.object({
  gameId: z.string().trim().min(1),
  title: reviewTitleSchema,
  body: reviewBodySchema,
  containsSpoilers: z.boolean().optional(),
});

export const updateReviewSchema = z.object({
  title: reviewTitleSchema,
  body: reviewBodySchema,
  containsSpoilers: z.boolean().optional(),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
