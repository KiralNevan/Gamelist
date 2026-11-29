import { describe, expect, it } from "vitest";
import { mapRawgGame } from "@/lib/rawg/mapper";
import type { RawgGame, RawgGameDetail } from "@/lib/rawg/types";

const baseGame: RawgGame = {
  id: 3498,
  slug: "grand-theft-auto-v",
  name: "Grand Theft Auto V",
  released: "2013-09-17",
  background_image: "https://media.rawg.io/gta.jpg",
  background_image_additional: "https://media.rawg.io/gta-bg.jpg",
  rating: 4.47,
  ratings_count: 6000,
  metacritic: 92,
  added: 20000,
  genres: [
    { id: 4, name: "Action", slug: "action" },
    { id: 4, name: "Action", slug: "action" },
    { id: 3, name: "Adventure", slug: "adventure" },
  ],
  platforms: [
    { platform: { id: 4, name: "PC", slug: "pc" } },
    { platform: { id: 4, name: "PC", slug: "pc" } },
    { platform: null },
  ],
  short_screenshots: [
    { id: 1, image: "https://img/1.jpg" },
    { id: 2, image: "https://img/1.jpg" },
  ],
};

describe("mapRawgGame", () => {
  it("maps list metadata and deduplicates genres, platforms, and screenshots", () => {
    const mapped = mapRawgGame(baseGame);

    expect(mapped).toMatchObject({
      rawgId: 3498,
      slug: "grand-theft-auto-v",
      name: "Grand Theft Auto V",
      description: null,
      coverUrl: "https://media.rawg.io/gta.jpg",
      backgroundUrl: "https://media.rawg.io/gta-bg.jpg",
      screenshots: ["https://img/1.jpg"],
      metacritic: 92,
      rawgRating: 4.47,
      rawgRatingsCount: 6000,
      rawgAdded: 20000,
    });
    expect(mapped.releasedAt?.toISOString()).toBe("2013-09-17T00:00:00.000Z");
    expect(mapped.genres).toEqual([
      { rawgId: 4, name: "Action", slug: "action" },
      { rawgId: 3, name: "Adventure", slug: "adventure" },
    ]);
    expect(mapped.platforms).toEqual([{ rawgId: 4, name: "PC", slug: "pc" }]);
  });

  it("maps detail description and additional screenshots", () => {
    const detail: RawgGameDetail = {
      ...baseGame,
      description_raw: "  A sprawling open-world game.  ",
      screenshots: [
        { id: 3, image: "https://img/2.jpg" },
        { id: 4, image: "https://img/1.jpg" },
      ],
    };

    const mapped = mapRawgGame(detail);

    expect(mapped.description).toBe("A sprawling open-world game.");
    expect(mapped.screenshots).toEqual(["https://img/1.jpg", "https://img/2.jpg"]);
  });

  it("handles missing optional metadata safely", () => {
    const minimal: RawgGame = {
      id: 1,
      slug: "",
      name: "  ",
      released: null,
      background_image: null,
      rating: 0,
      ratings_count: 0,
      metacritic: null,
      added: 0,
      genres: [],
      platforms: null,
      short_screenshots: [],
    };

    const mapped = mapRawgGame(minimal);

    expect(mapped.slug).toBe("game-1");
    expect(mapped.name).toBe("game-1");
    expect(mapped.description).toBeNull();
    expect(mapped.coverUrl).toBeNull();
    expect(mapped.backgroundUrl).toBeNull();
    expect(mapped.releasedAt).toBeNull();
    expect(mapped.metacritic).toBeNull();
    expect(mapped.rawgRating).toBe(0);
    expect(mapped.genres).toEqual([]);
    expect(mapped.platforms).toEqual([]);
  });

  it("normalizes slugs and rejects invalid release dates", () => {
    const game: RawgGame = {
      ...baseGame,
      slug: "  Grand Theft Auto V! ",
      released: "2013-13-99",
    };

    const mapped = mapRawgGame(game);

    expect(mapped.slug).toBe("grand-theft-auto-v");
    expect(mapped.releasedAt).toBeNull();
  });
});
