import { randomBytes } from "node:crypto";
import { Pool } from "pg";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { createBoard } from "../../server/db/boards";
import { cleanupExpired } from "../../server/operations/cleanup";
import { clientKey, consumeRateLimit } from "../../server/security/rate-limit";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL must point to a dedicated test database.");
const pool = new Pool({ connectionString });
const ids: string[] = [];
const keys: string[] = [];

afterAll(async () => {
  await pool.query("DELETE FROM boards WHERE public_id = ANY($1::text[])", [ids]);
  await pool.query("DELETE FROM rate_limits WHERE key = ANY($1::text[])", [keys]);
  await pool.end();
});

describe("database-backed operations", () => {
  it("enforces a shared limit under concurrent calls and resets expired windows", async () => {
    vi.stubEnv("RATE_LIMIT_SECRET", randomBytes(32).toString("hex"));
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("NODE_ENV", "test");
    const headers = new Headers();
    const key = clientKey("create", headers);
    keys.push(key);
    const results = await Promise.all(Array.from({ length: 10 }, () => consumeRateLimit("create", headers)));
    expect(results.filter((result) => result.allowed)).toHaveLength(5);
    expect(results.filter((result) => !result.allowed)).toHaveLength(5);
    await pool.query("UPDATE rate_limits SET expires_at = now() - interval '1 second' WHERE key = $1", [key]);
    expect((await consumeRateLimit("create", headers)).allowed).toBe(true);
    vi.unstubAllEnvs();
  });

  it("deletes expired boards and cascades picks while preserving active boards", async () => {
    const expired = await createBoard({ title: "Expired" });
    const active = await createBoard({ title: "Active" });
    ids.push(expired.publicId, active.publicId);
    await pool.query("UPDATE boards SET created_at = now() - interval '2 years', expires_at = now() - interval '1 second' WHERE public_id = $1", [expired.publicId]);
    await pool.query("INSERT INTO picks (board_id, slot_index, provider, provider_game_id, game_title, nickname) SELECT id, 0, 'igdb', '1', 'Game', 'Sam' FROM boards WHERE public_id = $1", [expired.publicId]);
    const pick = await pool.query("SELECT p.id FROM picks p JOIN boards b ON p.board_id = b.id WHERE b.public_id = $1", [expired.publicId]);
    const staleKey = randomBytes(32).toString("hex");
    keys.push(staleKey);
    await pool.query("INSERT INTO rate_limits (key, count, expires_at) VALUES ($1, 1, now() - interval '2 days')", [staleKey]);
    const result = await cleanupExpired();
    expect((await pool.query("SELECT key FROM rate_limits WHERE key = $1", [staleKey])).rowCount).toBe(0);
    expect(result.limits).toBeGreaterThanOrEqual(1);
    expect(result.boards).toBeGreaterThanOrEqual(1);
    expect((await pool.query("SELECT id FROM picks WHERE id = $1", [pick.rows[0].id])).rowCount).toBe(0);
    expect((await pool.query("SELECT id FROM boards WHERE public_id = $1", [active.publicId])).rowCount).toBe(1);
    expect((await cleanupExpired()).boards).toBe(0);
  });
});
