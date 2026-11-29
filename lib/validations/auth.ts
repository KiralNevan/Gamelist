import { z } from "zod";

export const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    USERNAME_PATTERN,
    "Username must be 3–30 characters using lowercase letters, numbers, or underscores.",
  );

export const emailSchema = z.string().trim().toLowerCase().email();

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  username: usernameSchema,
  email: emailSchema,
  password: z.string().min(10).max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;
