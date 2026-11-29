import { z } from "zod";
import { usernameSchema } from "@/lib/validations/auth";

const optionalBio = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().trim().max(500).nullable().optional(),
);

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  username: usernameSchema,
  bio: optionalBio,
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(10, "New password must be at least 10 characters.").max(128),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type ProfileInput = z.infer<typeof profileSchema>;
