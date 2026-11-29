import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { emailSchema } from "../lib/validations/auth";

function getEmailArgument() {
  const inline = process.argv.find((argument) => argument.startsWith("--email="));

  if (inline) {
    return inline.slice("--email=".length);
  }

  const index = process.argv.indexOf("--email");
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  const rawEmail = getEmailArgument();
  const parsedEmail = emailSchema.safeParse(rawEmail);

  if (!parsedEmail.success) {
    console.error("Usage: npm run make:admin -- --email=you@example.com");
    process.exitCode = 1;
    return;
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const email = parsedEmail.data;
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: "insensitive",
        },
      },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
      },
    });

    if (!user) {
      console.error(`No registered user found for ${email}. Register first.`);
      process.exitCode = 1;
      return;
    }

    if (user.role === "admin") {
      console.log(`@${user.username} (${user.email}) is already an admin.`);
      return;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { role: "admin" },
    });

    console.log(`Promoted @${user.username} (${user.email}) to admin.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
