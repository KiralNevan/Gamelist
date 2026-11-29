import { z } from "zod";

export const GAMES_PAGE_SIZE = 24;

export const gameSortSchema = z.enum(["popular", "rawg_rating", "newest", "name"]);

const optionalTrimmedString = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().max(100).optional(),
);

const optionalSlug = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
);

export const gameListQuerySchema = z.object({
  q: optionalTrimmedString.catch(undefined),
  genre: optionalSlug.catch(undefined),
  platform: optionalSlug.catch(undefined),
  sort: gameSortSchema.catch("popular"),
  page: z.coerce.number().int().min(1).catch(1),
});

export type GameListQuery = z.infer<typeof gameListQuerySchema>;
export type GameSort = z.infer<typeof gameSortSchema>;

export function parseGameListQuery(
  input: Record<string, string | string[] | undefined>,
): GameListQuery {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

  return gameListQuerySchema.parse({
    q: first(input.q),
    genre: first(input.genre),
    platform: first(input.platform),
    sort: first(input.sort),
    page: first(input.page),
  });
}
