import { describe, expect, it } from "vitest";
import { GAMES_PAGE_SIZE, parseGameListQuery } from "@/lib/validations/games";

describe("parseGameListQuery", () => {
  it("normalizes valid filter input", () => {
    expect(
      parseGameListQuery({
        q: "  Hades  ",
        genre: "Action",
        platform: "PC",
        sort: "rawg_rating",
        page: "2",
      }),
    ).toEqual({
      q: "Hades",
      genre: "action",
      platform: "pc",
      sort: "rawg_rating",
      page: 2,
    });
  });

  it("applies safe defaults", () => {
    expect(parseGameListQuery({})).toEqual({
      q: undefined,
      genre: undefined,
      platform: undefined,
      sort: "popular",
      page: 1,
    });
  });

  it("falls back safely on invalid values", () => {
    expect(
      parseGameListQuery({
        sort: "unknown",
        page: "-5",
        genre: "Not A Slug!",
        platform: "pc",
      }),
    ).toEqual({
      q: undefined,
      genre: undefined,
      platform: "pc",
      sort: "popular",
      page: 1,
    });
  });

  it("rejects an overlong search query", () => {
    expect(parseGameListQuery({ q: "a".repeat(101) }).q).toBeUndefined();
  });

  it("takes the first value from repeated query params", () => {
    expect(
      parseGameListQuery({
        q: ["Hades", "Other"],
        page: ["3", "4"],
      }),
    ).toMatchObject({
      q: "Hades",
      page: 3,
    });
  });

  it("exposes a 24-game page size", () => {
    expect(GAMES_PAGE_SIZE).toBe(24);
  });
});
