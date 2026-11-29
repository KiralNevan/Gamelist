import "server-only";
import { APIError } from "better-auth/api";

type GoogleProfileLike = {
  name: string;
  email: string;
  email_verified: boolean;
  picture?: string;
};

export function mapGoogleProfile(profile: GoogleProfileLike) {
  if (!profile.email_verified) {
    throw new APIError("FORBIDDEN", {
      message: "Google email must be verified.",
    });
  }

  return {
    name: profile.name,
    email: profile.email.trim().toLowerCase(),
    image: profile.picture,
    emailVerified: true as const,
  };
}
