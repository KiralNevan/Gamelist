import { beforeEach, describe, expect, it } from "vitest";
import { assertRateLimit, resetRateLimits } from "@/lib/rate-limit";

beforeEach(() => {
  resetRateLimits();
});

describe("rate limiter", () => {
  it("allows requests up to the limit then rejects with RATE_LIMITED", () => {
    for (let index = 0; index < 5; index++) {
      expect(() => assertRateLimit("admin:test", 5, 60_000)).not.toThrow();
    }

    try {
      assertRateLimit("admin:test", 5, 60_000);
      throw new Error("Expected rate limit error");
    } catch (error) {
      expect(error).toMatchObject({ code: "RATE_LIMITED" });
    }
  });

  it("keeps buckets independent", () => {
    for (let index = 0; index < 5; index++) {
      assertRateLimit("bucket-a", 5, 60_000);
    }

    expect(() => assertRateLimit("bucket-b", 5, 60_000)).not.toThrow();
  });
});
