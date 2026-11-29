import type { RawgGameDetail, RawgGamesResponse } from "./types";

type FetchLike = typeof fetch;
type SleepFn = (milliseconds: number) => Promise<void>;

export type RawgClientOptions = {
  apiKey: string;
  baseUrl?: string;
  fetchImpl?: FetchLike;
  sleepImpl?: SleepFn;
  requestDelayMs?: number;
  timeoutMs?: number;
  maxRetries?: number;
};

export class RawgError extends Error {
  constructor(
    public readonly status: number | null,
    message: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "RawgError";
  }
}

const defaultSleep: SleepFn = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

function retryAfterSeconds(response: Response) {
  const raw = response.headers.get("retry-after");

  if (!raw) {
    return undefined;
  }

  const seconds = Number(raw);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds;
  }

  const date = Date.parse(raw);

  if (!Number.isNaN(date)) {
    return Math.max(0, Math.ceil((date - Date.now()) / 1000));
  }

  return undefined;
}

function messageForStatus(status: number) {
  if (status === 401 || status === 403) {
    return "RAWG API key is invalid or missing.";
  }

  if (status === 404) {
    return "Game not found on RAWG.";
  }

  if (status === 429) {
    return "RAWG rate limit reached.";
  }

  if (status >= 500) {
    return "RAWG API is temporarily unavailable.";
  }

  return `RAWG request failed with status ${status}.`;
}

function backoffMilliseconds(attempt: number) {
  return 500 * 2 ** attempt;
}

export function createRawgClient(options: RawgClientOptions) {
  const baseUrl = options.baseUrl ?? "https://api.rawg.io/api";
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleepImpl ?? defaultSleep;
  const requestDelayMs = options.requestDelayMs ?? 250;
  const timeoutMs = options.timeoutMs ?? 15_000;
  const maxRetries = options.maxRetries ?? 3;

  let lastRequestAt = 0;

  async function throttle() {
    if (requestDelayMs <= 0 || lastRequestAt === 0) {
      return;
    }

    const elapsed = Date.now() - lastRequestAt;
    const wait = requestDelayMs - elapsed;

    if (wait > 0) {
      await sleep(wait);
    }
  }

  async function request<T>(
    path: string,
    params: Record<string, string | number | undefined> = {},
  ): Promise<T> {
    const url = new URL(`${baseUrl}${path}`);
    url.searchParams.set("key", options.apiKey);

    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(name, String(value));
      }
    }

    let lastError: RawgError | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      await throttle();
      lastRequestAt = Date.now();

      let response: Response;

      try {
        response = await fetchImpl(url, {
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch {
        lastError = new RawgError(null, "Could not reach the RAWG API.");

        if (attempt < maxRetries) {
          await sleep(backoffMilliseconds(attempt));
          continue;
        }

        throw lastError;
      }

      if (response.ok) {
        return (await response.json()) as T;
      }

      const retryAfter = retryAfterSeconds(response);

      if ((response.status === 429 || response.status >= 500) && attempt < maxRetries) {
        await sleep(retryAfter !== undefined ? retryAfter * 1000 : backoffMilliseconds(attempt));
        continue;
      }

      throw new RawgError(response.status, messageForStatus(response.status), retryAfter);
    }

    throw lastError ?? new RawgError(null, "RAWG request failed.");
  }

  return {
    async fetchPopularGames(page = 1, pageSize = 40) {
      const data = await request<RawgGamesResponse>("/games", {
        ordering: "-added",
        page,
        page_size: pageSize,
      });

      return data.results ?? [];
    },

    async searchGames(query: string, pageSize = 10) {
      const data = await request<RawgGamesResponse>("/games", {
        search: query,
        page_size: pageSize,
      });

      return data.results ?? [];
    },

    async fetchGameDetail(rawgId: number) {
      return request<RawgGameDetail>(`/games/${rawgId}`);
    },
  };
}

export type RawgClient = ReturnType<typeof createRawgClient>;
