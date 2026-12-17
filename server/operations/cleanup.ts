import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "../db/client";

const BATCH_SIZE = 500;
const MAX_BATCHES = 10;

export async function cleanupExpired() {
  let boards = 0;
  let limits = 0;
  let backlog = false;
  for (let i = 0; i < MAX_BATCHES; i++) {
    const result = await getDb().execute(sql`
      DELETE FROM boards WHERE id IN (
        SELECT id FROM boards WHERE expires_at <= clock_timestamp()
        ORDER BY expires_at LIMIT ${BATCH_SIZE} FOR UPDATE SKIP LOCKED
      ) RETURNING id
    `);
    boards += result.rowCount ?? 0;
    if ((result.rowCount ?? 0) < BATCH_SIZE) break;
    if (i === MAX_BATCHES - 1) backlog = true;
  }
  for (let i = 0; i < MAX_BATCHES; i++) {
    const result = await getDb().execute(sql`
      DELETE FROM rate_limits WHERE key IN (
        SELECT key FROM rate_limits WHERE expires_at < clock_timestamp() - interval '1 day'
        ORDER BY expires_at LIMIT ${BATCH_SIZE} FOR UPDATE SKIP LOCKED
      ) RETURNING key
    `);
    limits += result.rowCount ?? 0;
    if ((result.rowCount ?? 0) < BATCH_SIZE) break;
    if (i === MAX_BATCHES - 1) backlog = true;
  }
  return { boards, limits, backlog };
}
