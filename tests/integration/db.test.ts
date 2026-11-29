import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";

describe("database test setup", () => {
  it("connects, inserts, and reads a row", async () => {
    const slug = `test-db-genre-${crypto.randomUUID()}`;

    const created = await prisma.genre.create({
      data: {
        name: "Test Genre",
        slug,
      },
    });

    const found = await prisma.genre.findUnique({
      where: { id: created.id },
    });

    expect(found?.slug).toBe(slug);

    await prisma.genre.delete({
      where: { id: created.id },
    });
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});
