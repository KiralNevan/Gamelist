import { describe, expect, it } from "vitest";
import { libraryEntryIdSchema, saveLibraryEntrySchema } from "@/lib/validations/library";

describe("library validation", () => {
  it("accepts a complete valid entry", () => {
    const parsed = saveLibraryEntrySchema.parse({
      gameId: "game_1",
      status: "PLAYING",
      rating: 8,
      hoursPlayed: 12.5,
      notes: "A private note",
      isFavorite: true,
      startedAt: "2026-01-01",
      finishedAt: "2026-02-01",
    });

    expect(parsed.rating).toBe(8);
    expect(parsed.startedAt?.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(parsed.notes).toBe("A private note");
  });

  it("allows optional fields to be absent or null", () => {
    const parsed = saveLibraryEntrySchema.parse({
      gameId: "game_1",
      status: "PLAN_TO_PLAY",
      rating: null,
      hoursPlayed: null,
      notes: null,
    });

    expect(parsed.rating).toBeNull();
    expect(parsed.hoursPlayed).toBeNull();
    expect(parsed.notes).toBeNull();
    expect(parsed.isFavorite).toBeUndefined();
  });

  it("rejects an invalid rating", () => {
    const base = { gameId: "game_1", status: "PLAYING" as const };

    expect(saveLibraryEntrySchema.safeParse({ ...base, rating: 0 }).success).toBe(false);
    expect(saveLibraryEntrySchema.safeParse({ ...base, rating: 11 }).success).toBe(false);
  });

  it("rejects invalid hours", () => {
    const base = { gameId: "game_1", status: "PLAYING" as const };

    expect(saveLibraryEntrySchema.safeParse({ ...base, hoursPlayed: -1 }).success).toBe(false);
    expect(saveLibraryEntrySchema.safeParse({ ...base, hoursPlayed: 12.34 }).success).toBe(false);
    expect(saveLibraryEntrySchema.safeParse({ ...base, hoursPlayed: 10_000 }).success).toBe(false);
  });

  it("rejects notes over 2000 characters", () => {
    const result = saveLibraryEntrySchema.safeParse({
      gameId: "game_1",
      status: "PLAYING",
      notes: "x".repeat(2001),
    });

    expect(result.success).toBe(false);
  });

  it("rejects a finish date before the start date", () => {
    const result = saveLibraryEntrySchema.safeParse({
      gameId: "game_1",
      status: "COMPLETED",
      startedAt: "2026-02-01",
      finishedAt: "2026-01-01",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid status and empty entry id", () => {
    expect(
      saveLibraryEntrySchema.safeParse({
        gameId: "game_1",
        status: "NOT_A_STATUS",
      }).success,
    ).toBe(false);
    expect(libraryEntryIdSchema.safeParse("").success).toBe(false);
  });

  it("normalizes an empty note to null", () => {
    const parsed = saveLibraryEntrySchema.parse({
      gameId: "game_1",
      status: "PLAYING",
      notes: "   ",
    });

    expect(parsed.notes).toBeNull();
  });
});
