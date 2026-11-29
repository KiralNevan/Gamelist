import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { mapGoogleProfile } from "@/lib/auth-google";
import { generateUniqueUsername } from "@/lib/auth-username";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { usernameSchema } from "@/lib/validations/auth";

const googleProvider =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          mapProfileToUser: mapGoogleProfile,
        },
      }
    : undefined;

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    requireEmailVerification: false,
  },
  socialProviders: googleProvider,
  account: {
    accountLinking: {
      enabled: false,
    },
  },
  user: {
    additionalFields: {
      username: {
        type: "string",
        required: false,
        input: true,
      },
      bio: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  plugins: [admin()],
  trustedOrigins: [env.BETTER_AUTH_URL],
  rateLimit: {
    enabled: env.NODE_ENV !== "test",
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const rawUsername = typeof user.username === "string" ? user.username : "";
          let username: string;

          if (rawUsername.trim()) {
            const parsed = usernameSchema.safeParse(rawUsername);

            if (!parsed.success) {
              throw new APIError("BAD_REQUEST", {
                message:
                  "Username must be 3–30 characters using lowercase letters, numbers, or underscores.",
              });
            }

            username = parsed.data;
          } else {
            username = await generateUniqueUsername(String(user.name ?? user.email ?? "player"));
          }

          const existing = await prisma.user.findUnique({
            where: { username },
            select: { id: true },
          });

          if (existing) {
            throw new APIError("CONFLICT", {
              message: "Username is already taken.",
            });
          }

          return {
            data: {
              ...user,
              email: String(user.email).trim().toLowerCase(),
              username,
              role: "user",
              banned: false,
            },
          };
        },
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
});
