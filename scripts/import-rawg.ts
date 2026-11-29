import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { createRawgClient, RawgError } from "../lib/rawg/client-core";
import { mapRawgGame } from "../lib/rawg/mapper";
import type { RawgGame, RawgGameDetail } from "../lib/rawg/types";

type Args = {
  query?: string;
  popular: number;
};

function getArgument(name: string) {
  const inline = process.argv.find((argument) => argument.startsWith(`--${name}=`));

  if (inline) {
    return inline.slice(name.length + 3);
  }

  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function parseArgs(): Args {
  const query = getArgument("query")?.trim();
  const popularRaw = getArgument("popular") ?? "500";
  const popular = Number(popularRaw);

  if (!Number.isInteger(popular) || popular <= 0 || popular > 2000) {
    throw new Error("--popular must be an integer between 1 and 2000.");
  }

  return {
    query: query || undefined,
    popular,
  };
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

const connectionString = process.env.DATABASE_URL;
const apiKey = process.env.RAWG_API_KEY;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

if (!apiKey) {
  throw new Error("RAWG_API_KEY is not set");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const rawg = createRawgClient({ apiKey });

async function importGame(rawgGame: RawgGame | RawgGameDetail) {
  const mapped = mapRawgGame(rawgGame);

  await prisma.$transaction(async (tx) => {
    const genreIds: string[] = [];
    for (const genre of mapped.genres) {
      const row = await tx.genre.upsert({
        where: { slug: genre.slug },
        update: {
          rawgId: genre.rawgId,
          name: genre.name,
        },
        create: {
          rawgId: genre.rawgId,
          name: genre.name,
          slug: genre.slug,
        },
        select: { id: true },
      });

      genreIds.push(row.id);
    }

    const platformIds: string[] = [];
    for (const platform of mapped.platforms) {
      const row = await tx.platform.upsert({
        where: { slug: platform.slug },
        update: {
          rawgId: platform.rawgId,
          name: platform.name,
        },
        create: {
          rawgId: platform.rawgId,
          name: platform.name,
          slug: platform.slug,
        },
        select: { id: true },
      });

      platformIds.push(row.id);
    }

    const common = {
      slug: mapped.slug,
      name: mapped.name,
      description: mapped.description,
      coverUrl: mapped.coverUrl,
      backgroundUrl: mapped.backgroundUrl,
      screenshots: mapped.screenshots,
      releasedAt: mapped.releasedAt,
      metacritic: mapped.metacritic,
      rawgRating: mapped.rawgRating,
      rawgRatingsCount: mapped.rawgRatingsCount,
      rawgAdded: mapped.rawgAdded,
    };

    await tx.game.upsert({
      where: { rawgId: mapped.rawgId },
      update: {
        ...common,
        genres: { set: genreIds.map((id) => ({ id })) },
        platforms: { set: platformIds.map((id) => ({ id })) },
      },
      create: {
        rawgId: mapped.rawgId,
        ...common,
        ...(genreIds.length ? { genres: { connect: genreIds.map((id) => ({ id })) } } : {}),
        ...(platformIds.length
          ? { platforms: { connect: platformIds.map((id) => ({ id })) } }
          : {}),
      },
      select: { id: true },
    });
  });

  return mapped;
}

async function fetchDetailOrFallback(game: RawgGame) {
  try {
    return await rawg.fetchGameDetail(game.id);
  } catch (error) {
    if (error instanceof RawgError && (error.status === 401 || error.status === 429)) {
      throw error;
    }

    console.warn(`Detail unavailable for ${game.name}: ${errorMessage(error)}`);
    return game;
  }
}

async function importPopular(limit: number) {
  const pageSize = 40;
  const pages = Math.ceil(limit / pageSize);
  let imported = 0;
  let failed = 0;

  for (let page = 1; page <= pages; page++) {
    let games: RawgGame[];

    try {
      games = await rawg.fetchPopularGames(page, pageSize);
    } catch (error) {
      console.error(`Could not fetch page ${page}: ${errorMessage(error)}`);
      break;
    }

    if (games.length === 0) {
      break;
    }

    for (const game of games) {
      if (imported + failed >= limit) {
        break;
      }

      try {
        const detail = await fetchDetailOrFallback(game);
        const mapped = await importGame(detail);
        imported++;

        if (imported % 25 === 0) {
          console.log(`Imported ${imported}/${limit}: ${mapped.name}`);
        }
      } catch (error) {
        failed++;
        console.error(`Failed ${game.name}: ${errorMessage(error)}`);
      }
    }

    if (imported + failed >= limit) {
      break;
    }
  }

  console.log(`Import finished: ${imported} imported, ${failed} failed.`);
  return { imported, failed };
}

async function importQuery(query: string) {
  const results = await rawg.searchGames(query, 5);

  if (results.length === 0) {
    throw new Error(`No RAWG game found for "${query}".`);
  }

  const match =
    results.find((game) => game.name.toLowerCase() === query.toLowerCase()) ?? results[0];

  const detail = await fetchDetailOrFallback(match);
  const mapped = await importGame(detail);

  console.log(`Imported ${mapped.name} (${mapped.slug}).`);
  return mapped;
}

async function main() {
  const args = parseArgs();

  if (args.query) {
    if (getArgument("popular")) {
      console.warn("Both --query and --popular were provided; using --query.");
    }

    await importQuery(args.query);
    return;
  }

  await importPopular(args.popular);
}

main()
  .catch((error) => {
    console.error(errorMessage(error));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
