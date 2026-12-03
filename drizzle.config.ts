import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local", quiet: true });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  // Empty until credentials exist; `generate` does not need a connection.
  dbCredentials: { url: process.env.DIRECT_URL ?? "" },
});
