import { defineConfig } from "prisma/config";
import "dotenv/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    // Start with environment variable, fallback to hardcoded (development only)
    url: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/simpotdes?schema=public",
  },
});
