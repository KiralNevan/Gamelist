import { config } from "dotenv";

config({ path: ".env.test" });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL is not set. Copy .env.test.example to .env.test.");
}

process.env.DATABASE_URL = testDatabaseUrl;
