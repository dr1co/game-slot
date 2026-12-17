import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & { gameSlotPool?: Pool };

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required.");
  return new Pool({ connectionString, max: 5 });
}

export function getDb() {
  const pool = globalForDb.gameSlotPool ??= createPool();
  return drizzle(pool);
}
