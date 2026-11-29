import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const genres = [
  ["Action", "action"],
  ["Adventure", "adventure"],
  ["RPG", "rpg"],
  ["Shooter", "shooter"],
  ["Platformer", "platformer"],
  ["Puzzle", "puzzle"],
  ["Strategy", "strategy"],
  ["Simulation", "simulation"],
  ["Sports", "sports"],
  ["Racing", "racing"],
  ["Fighting", "fighting"],
  ["Indie", "indie"],
  ["Casual", "casual"],
  ["Arcade", "arcade"],
] as const;

const platforms = [
  ["PC", "pc"],
  ["PlayStation 5", "playstation-5"],
  ["PlayStation 4", "playstation-4"],
  ["Xbox Series X|S", "xbox-series-x-s"],
  ["Xbox One", "xbox-one"],
  ["Nintendo Switch", "nintendo-switch"],
  ["iOS", "ios"],
  ["Android", "android"],
  ["macOS", "macos"],
  ["Linux", "linux"],
] as const;

async function main() {
  for (const [name, slug] of genres) {
    await prisma.genre.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
  }

  for (const [name, slug] of platforms) {
    await prisma.platform.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
  }

  const [genreCount, platformCount] = await Promise.all([
    prisma.genre.count(),
    prisma.platform.count(),
  ]);

  console.log(`Seed complete: ${genreCount} genres, ${platformCount} platforms.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
