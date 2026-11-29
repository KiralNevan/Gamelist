import { describe, expect, it } from "vitest";
import { mapGoogleProfile } from "@/lib/auth-google";

describe("mapGoogleProfile", () => {
  it("maps a verified Google profile and normalizes the email", () => {
    const mapped = mapGoogleProfile({
      name: "Test User",
      email: "  Test.User@Example.com ",
      email_verified: true,
      picture: "https://lh3.googleusercontent.com/avatar",
    });

    expect(mapped).toEqual({
      name: "Test User",
      email: "test.user@example.com",
      image: "https://lh3.googleusercontent.com/avatar",
      emailVerified: true,
    });
  });

  it("rejects an unverified Google email", () => {
    expect(() =>
      mapGoogleProfile({
        name: "Test User",
        email: "test@example.com",
        email_verified: false,
      }),
    ).toThrow("Google email must be verified.");
  });
});
