import { describe, expect, it, vi } from "vitest";
import { createRawgClient, type RawgClientOptions } from "@/lib/rawg/client-core";
import type { RawgGame, RawgGameDetail } from "@/lib/rawg/types";

const game: RawgGame = {
  id: 3498,
  slug: "grand-theft-auto-v",
  name: "Grand Theft Auto V",
  released: "2013-09-17",
  background_image: "https://media.rawg.io/gta.jpg",
  rating: 4.47,
  ratings_count: 6000,
  metacritic: 92,
  added: 20000,
  genres: [{ id: 4, name: "Action", slug: "action" }],
  platforms: [{ platform: { id: 4, name: "PC", slug: "pc" } }],
  short_screenshots: [],
};

function jsonResponse(body: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      ...headers,
    },
  });
}

type FetchMock = ReturnType<typeof vi.fn>;

function createClient(fetchMock: FetchMock, overrides: Partial<RawgClientOptions> = {}) {
  return createRawgClient({
    apiKey: "test-key",
    fetchImpl: fetchMock as unknown as typeof fetch,
    sleepImpl: vi.fn(async () => {}) as unknown as (milliseconds: number) => Promise<void>,
    requestDelayMs: 0,
    timeoutMs: 1000,
    maxRetries: 2,
    ...overrides,
  });
}

function requestUrl(fetchMock: FetchMock) {
  return new URL(String(fetchMock.mock.calls[0][0]));
}

describe("RawgClient", () => {
  it("fetches popular games with ordering and pagination", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ count: 1, results: [game] }));
    const client = createClient(fetchMock);

    await expect(client.fetchPopularGames(2, 10)).resolves.toEqual([game]);

    const url = requestUrl(fetchMock);
    expect(url.pathname).toBe("/api/games");
    expect(url.searchParams.get("key")).toBe("test-key");
    expect(url.searchParams.get("ordering")).toBe("-added");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("page_size")).toBe("10");
  });

  it("searches games by query", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ count: 1, results: [game] }));
    const client = createClient(fetchMock);

    await expect(client.searchGames("hades", 5)).resolves.toEqual([game]);

    const url = requestUrl(fetchMock);
    expect(url.searchParams.get("search")).toBe("hades");
    expect(url.searchParams.get("page_size")).toBe("5");
  });

  it("fetches a single game detail", async () => {
    const detail: RawgGameDetail = {
      ...game,
      description_raw: "Open world.",
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(detail));
    const client = createClient(fetchMock);

    await expect(client.fetchGameDetail(3498)).resolves.toEqual(detail);
    expect(requestUrl(fetchMock).pathname).toBe("/api/games/3498");
  });

  it("retries a rate-limited request", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("{}", {
          status: 429,
          headers: { "retry-after": "0" },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(game));
    const sleepMock = vi.fn(async () => {});
    const client = createClient(fetchMock, {
      sleepImpl: sleepMock as unknown as (milliseconds: number) => Promise<void>,
    });

    await expect(client.fetchGameDetail(1)).resolves.toEqual(game);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleepMock).toHaveBeenCalledWith(0);
  });

  it("does not retry an invalid key and never includes the key in the error", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 401 }));
    const client = createClient(fetchMock);

    try {
      await client.fetchGameDetail(1);
      throw new Error("Expected RawgError");
    } catch (error) {
      expect(error).toMatchObject({ status: 401 });
      expect((error as Error).message).not.toContain("test-key");
    }

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a network failure", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(jsonResponse(game));
    const client = createClient(fetchMock);

    await expect(client.fetchGameDetail(1)).resolves.toEqual(game);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
