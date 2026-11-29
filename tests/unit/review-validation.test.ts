import { describe, expect, it } from "vitest";
import { createReviewSchema, reviewIdSchema, updateReviewSchema } from "@/lib/validations/reviews";

const validBody = "This is a review body with enough characters.";

describe("review validation", () => {
  it("accepts a valid review and normalizes an empty title", () => {
    const parsed = createReviewSchema.parse({
      gameId: "game_1",
      title: "   ",
      body: `  ${validBody}  `,
      containsSpoilers: true,
    });

    expect(parsed.title).toBeNull();
    expect(parsed.body).toBe(validBody);
    expect(parsed.containsSpoilers).toBe(true);
  });

  it("rejects a body shorter than 20 characters", () => {
    const result = createReviewSchema.safeParse({
      gameId: "game_1",
      body: "Too short",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a body longer than 5000 characters and a title over 120", () => {
    expect(
      createReviewSchema.safeParse({
        gameId: "game_1",
        body: "x".repeat(5001),
      }).success,
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({
        gameId: "game_1",
        title: "x".repeat(121),
        body: validBody,
      }).success,
    ).toBe(false);
  });

  it("validates update input and review ids", () => {
    expect(
      updateReviewSchema.safeParse({
        title: "Updated",
        body: validBody,
        containsSpoilers: false,
      }).success,
    ).toBe(true);
    expect(reviewIdSchema.safeParse("").success).toBe(false);
  });
});
