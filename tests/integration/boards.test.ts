import { createHash } from "node:crypto";
import { Pool } from "pg";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { createBoard, getPublicBoard } from "../../server/db/boards";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required for integration tests.");
const pool = new Pool({ connectionString });
const createdIds: string[] = [];

afterAll(async () => {
  await pool.query("DELETE FROM boards WHERE public_id = ANY($1::text[])", [createdIds]);
  await pool.end();
});

describe("board persistence", () => {
  it("persists a board, hides its token hash, and rejects it after expiry", async () => {
    const created = await createBoard({ title: "  My board  ", description: " Hello " });
    createdIds.push(created.publicId);
    const board = await getPublicBoard(created.publicId);
    expect(board).toMatchObject({ title: "My board", description: "Hello", capacity: 12 });
    expect(board).not.toHaveProperty("managementTokenHash");
    const stored = await pool.query("SELECT management_token_hash FROM boards WHERE public_id = $1", [created.publicId]);
    expect(stored.rows[0].management_token_hash).toBe(createHash("sha256").update(created.managementToken).digest("hex"));
    expect(await getPublicBoard(created.publicId)).toEqual(board);
    await pool.query("UPDATE boards SET created_at = now() - interval '2 years', expires_at = now() - interval '1 second' WHERE public_id = $1", [created.publicId]);
    expect(await getPublicBoard(created.publicId)).toBeNull();
  });

  it("returns no board for a missing identifier", async () => {
    expect(await getPublicBoard("missing")).toBeNull();
  });
});
