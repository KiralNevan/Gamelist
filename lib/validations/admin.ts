import { z } from "zod";

export const adminIdSchema = z.string().trim().min(1);

export const adminRawgSearchSchema = z.object({
  query: z.string().trim().min(2).max(100),
});

export const adminRawgImportSchema = z.object({
  rawgId: z.number().int().positive(),
});

const allowedImageUrl = z.url().refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "media.rawg.io";
  } catch {
    return false;
  }
}, "Image URL must use https://media.rawg.io.");

export const adminGameUpdateSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(20_000).nullable().optional(),
  coverUrl: allowedImageUrl.nullable().optional(),
  backgroundUrl: allowedImageUrl.nullable().optional(),
  releasedAt: z.coerce.date().nullable().optional(),
  metacritic: z.number().int().min(0).max(100).nullable().optional(),
});

export const adminGameUpdateActionSchema = adminGameUpdateSchema.extend({
  gameId: z.string().trim().min(1),
});

export const adminGameHideSchema = z.object({
  gameId: z.string().trim().min(1),
  reason: z.string().trim().min(3).max(500),
});

export const adminGameRefreshSchema = z.object({
  gameId: z.string().trim().min(1),
});

export const adminUserBanSchema = z.object({
  userId: z.string().trim().min(1),
  reason: z.string().trim().min(3).max(500),
  durationDays: z.number().int().min(1).max(3650).optional(),
});

export const adminUserUnbanSchema = z.object({
  userId: z.string().trim().min(1),
});

export const adminRoleChangeSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.enum(["user", "admin"]),
});

export const adminReviewIdSchema = z.object({
  reviewId: z.string().trim().min(1),
});

export const adminReviewReasonSchema = z.object({
  reviewId: z.string().trim().min(1),
  reason: z.string().trim().min(3).max(500),
});

export const adminReviewDeleteSchema = z.object({
  reviewId: z.string().trim().min(1),
});

export type AdminGameUpdateInput = z.infer<typeof adminGameUpdateSchema>;
