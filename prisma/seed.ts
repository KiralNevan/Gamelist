import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { GameStatus } from "../generated/prisma/client";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET ?? "seed-secret-seed-secret-seed-secret-1234",
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
  },
  user: {
    additionalFields: {
      username: {
        type: "string",
        required: false,
        input: true,
      },
      bio: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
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

const demoUsers = [
  {
    email: "demo@gamelist.test",
    username: "demo_player",
    name: "Demo Player",
    password: "DemoPassword123!",
    role: "user",
    bio: "Demo account for exploring GameList.",
  },
  {
    email: "admin@gamelist.test",
    username: "demo_admin",
    name: "Demo Admin",
    password: "AdminPassword123!",
    role: "admin",
    bio: "Demo admin account for the Admin Core.",
  },
] as const;

const demoEntryDefinitions = [
  {
    status: GameStatus.PLAYING,
    rating: 8,
    hoursPlayed: 12.5,
    notes: "Currently working through the campaign.",
    isFavorite: true,
  },
  {
    status: GameStatus.COMPLETED,
    rating: 9,
    hoursPlayed: 30,
    notes: "Finished the main story.",
    isFavorite: false,
    startedAt: new Date("2025-01-10T00:00:00.000Z"),
    finishedAt: new Date("2025-02-01T00:00:00.000Z"),
  },
  {
    status: GameStatus.PLAN_TO_PLAY,
    rating: null,
    hoursPlayed: null,
    notes: null,
    isFavorite: false,
  },
  {
    status: GameStatus.ON_HOLD,
    rating: 7,
    hoursPlayed: 5,
    notes: "Paused for now.",
    isFavorite: false,
  },
];

const reviewBodies = [
  "This game has a strong opening and a surprisingly memorable ending.",
  "A polished experience with a few rough edges, but worth playing.",
  "The pacing drags in places, yet the art direction keeps it engaging.",
];

async function ensureDemoUser(input: (typeof demoUsers)[number]): Promise<{ id: string }> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        role: input.role,
        banned: false,
        banReason: null,
        banExpires: null,
        emailVerified: true,
      },
    });

    return existing;
  }

  await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: input.email,
      password: input.password,
      username: input.username,
      bio: input.bio,
    },
  });

  const created = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (!created) {
    throw new Error(`Demo user ${input.email} was not created.`);
  }

  await prisma.user.update({
    where: { id: created.id },
    data: {
      role: input.role,
      emailVerified: true,
    },
  });

  return created;
}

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

  const demoAccounts: Array<{ id: string; email: string }> = [];
  for (const input of demoUsers) {
    const user = await ensureDemoUser(input);
    demoAccounts.push({ ...user, email: input.email });
  }

  const games = await prisma.game.findMany({
    where: { isHidden: false },
    orderBy: { rawgAdded: "desc" },
    take: 6,
    select: { id: true, name: true },
  });

  let entryCount = 0;
  if (demoAccounts.length > 0) {
    for (const [index, game] of games.entries()) {
      const definition = demoEntryDefinitions[index % demoEntryDefinitions.length];
      const userId = demoAccounts[index % Math.min(2, demoAccounts.length)].id;

      await prisma.libraryEntry.upsert({
        where: {
          userId_gameId: { userId, gameId: game.id },
        },
        update: definition,
        create: {
          userId,
          gameId: game.id,
          ...definition,
        },
      });
      entryCount++;
    }
  }

  let reviewCount = 0;
  if (demoAccounts.length > 0) {
    for (const [index, game] of games.slice(0, 3).entries()) {
      const userId = demoAccounts[index % Math.min(2, demoAccounts.length)].id;

      await prisma.review.upsert({
        where: {
          userId_gameId: { userId, gameId: game.id },
        },
        update: {
          title: `Thoughts on ${game.name}`,
          body: reviewBodies[index % reviewBodies.length],
          containsSpoilers: index === 1,
          isHidden: false,
          hiddenAt: null,
          hiddenById: null,
          moderationReason: null,
        },
        create: {
          userId,
          gameId: game.id,
          title: `Thoughts on ${game.name}`,
          body: reviewBodies[index % reviewBodies.length],
          containsSpoilers: index === 1,
        },
      });
      reviewCount++;
    }
  }

  const [genreCount, platformCount, gameCount] = await Promise.all([
    prisma.genre.count(),
    prisma.platform.count(),
    prisma.game.count(),
  ]);

  console.log(
    `Seed complete: ${genreCount} genres, ${platformCount} platforms, ${gameCount} games.`,
  );
  console.log(
    `Demo data: ${demoAccounts.length} users, ${entryCount} library entries, ${reviewCount} reviews.`,
  );

  if (gameCount < 500) {
    console.warn(
      "Catalog has fewer than 500 games. Run `npm run import:rawg -- --popular=500` for demo data.",
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
