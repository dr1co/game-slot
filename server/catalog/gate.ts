import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "../db/client";

export class CatalogBusyError extends Error {}

// Serialize provider calls across instances and keep at least 400ms between starts.
// The lock is released automatically on errors or a lost database connection.
export async function withCatalogGate<T>(fn: () => Promise<T>): Promise<T> {
  try {
    const outcome = await getDb().transaction(async (tx) => {
      await tx.execute(sql`SET LOCAL lock_timeout = '500ms'`);
      await tx.execute(sql`INSERT INTO catalog_gate (key, last_request_at) VALUES ('igdb', '-infinity') ON CONFLICT (key) DO NOTHING`);
      const result = await tx.execute(sql`SELECT last_request_at <= clock_timestamp() - interval '400 milliseconds' AS allowed FROM catalog_gate WHERE key = 'igdb' FOR UPDATE`);
      if (!result.rows[0]?.allowed) throw new CatalogBusyError();
      await tx.execute(sql`UPDATE catalog_gate SET last_request_at = clock_timestamp() WHERE key = 'igdb'`);
      try {
        return { value: await fn() } as const;
      } catch (error) {
        return { error } as const;
      }
    });
    if ("error" in outcome) throw outcome.error;
    return outcome.value;
  } catch (error) {
    if (error instanceof CatalogBusyError) throw error;
    // Drizzle wraps driver errors; detect a lock timeout without exposing the original error.
    if (error instanceof Error && "cause" in error && (error.cause as { code?: string })?.code === "55P03") {
      throw new CatalogBusyError();
    }
    throw error;
  }
}
