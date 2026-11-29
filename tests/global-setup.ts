import { execSync } from "node:child_process";
import { config } from "dotenv";

export async function setup() {
  config({ path: ".env.test" });

  const testDatabaseUrl = process.env.TEST_DATABASE_URL;

  if (!testDatabaseUrl) {
    throw new Error("TEST_DATABASE_URL is not set. Copy .env.test.example to .env.test.");
  }

  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: testDatabaseUrl,
    },
  });
}
