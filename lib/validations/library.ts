import { z } from "zod";

export const libraryStatusSchema = z.enum([
  "PLAYING",
  "COMPLETED",
  "ON_HOLD",
  "DROPPED",
  "PLAN_TO_PLAY",
]);

export const libraryEntryIdSchema = z.string().trim().min(1, "Entry is required.");

const notesSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().trim().max(2000).nullable().optional(),
);

const hoursSchema = z
  .number()
  .min(0)
  .max(9999.9)
  .refine(
    (value) => Math.abs(Math.round(value * 10) - value * 10) < 1e-9,
    "Use at most one decimal place.",
  )
  .nullable()
  .optional();

export const saveLibraryEntrySchema = z
  .object({
    gameId: z.string().trim().min(1),
    status: libraryStatusSchema,
    rating: z.number().int().min(1).max(10).nullable().optional(),
    hoursPlayed: hoursSchema,
    notes: notesSchema,
    isFavorite: z.boolean().optional(),
    startedAt: z.coerce.date().nullable().optional(),
    finishedAt: z.coerce.date().nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.startedAt && value.finishedAt && value.finishedAt < value.startedAt) {
      ctx.addIssue({
        code: "custom",
        path: ["finishedAt"],
        message: "Finish date cannot be before start date.",
      });
    }
  });

export type SaveLibraryEntryInput = z.infer<typeof saveLibraryEntrySchema>;
