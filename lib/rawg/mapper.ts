import type {
  MappedGame,
  MappedGameGenre,
  MappedGamePlatform,
  RawgGame,
  RawgGameDetail,
} from "./types";

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseReleased(value: string | null | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function uniqueImages(...lists: Array<Array<{ image: string }> | undefined>) {
  const images = new Set<string>();

  for (const list of lists) {
    for (const screenshot of list ?? []) {
      if (screenshot.image) {
        images.add(screenshot.image);
      }
    }
  }

  return [...images];
}

export function mapRawgGame(rawg: RawgGame | RawgGameDetail): MappedGame {
  const detail = rawg as RawgGameDetail;
  const slug = normalizeSlug(rawg.slug || rawg.name) || `game-${rawg.id}`;
  const description = detail.description_raw?.trim() || null;

  const genresById = new Map<string, MappedGameGenre>();
  for (const genre of rawg.genres ?? []) {
    if (genre?.id && genre.name && genre.slug) {
      genresById.set(genre.slug, {
        rawgId: genre.id,
        name: genre.name,
        slug: genre.slug,
      });
    }
  }

  const platformsById = new Map<string, MappedGamePlatform>();
  for (const entry of rawg.platforms ?? []) {
    const platform = entry?.platform;

    if (platform?.id && platform.name && platform.slug) {
      platformsById.set(platform.slug, {
        rawgId: platform.id,
        name: platform.name,
        slug: platform.slug,
      });
    }
  }

  return {
    rawgId: rawg.id,
    slug,
    name: rawg.name.trim() || slug,
    description,
    coverUrl: rawg.background_image ?? null,
    backgroundUrl: rawg.background_image_additional ?? rawg.background_image ?? null,
    screenshots: uniqueImages(rawg.short_screenshots, detail.screenshots),
    releasedAt: parseReleased(rawg.released),
    metacritic: Number.isInteger(rawg.metacritic) ? rawg.metacritic : null,
    rawgRating: Number.isFinite(rawg.rating) ? rawg.rating : null,
    rawgRatingsCount: Number.isFinite(rawg.ratings_count)
      ? Math.max(0, Math.trunc(rawg.ratings_count))
      : 0,
    rawgAdded: Number.isFinite(rawg.added) ? Math.max(0, Math.trunc(rawg.added)) : 0,
    genres: [...genresById.values()],
    platforms: [...platformsById.values()],
  };
}
