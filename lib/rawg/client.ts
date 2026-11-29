import "server-only";
import { env } from "@/lib/env";
import { createRawgClient, type RawgClient } from "./client-core";

let client: RawgClient | undefined;

export function getRawgClient() {
  if (!env.RAWG_API_KEY) {
    throw new Error("RAWG_API_KEY is not configured.");
  }

  client ??= createRawgClient({ apiKey: env.RAWG_API_KEY });

  return client;
}
