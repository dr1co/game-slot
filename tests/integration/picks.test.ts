import { Pool } from "pg";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { createBoard } from "../../server/db/boards";
import { removePick, submitPick } from "../../server/db/picks";
import { getManagedBoard } from "../../server/db/management";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required for integration tests.");
const pool = new Pool({ connectionString });
const createdIds: string[] = [];

async function board() {
  const result = await createBoard({ title: "Test board" });
  createdIds.push(result.publicId);
  return result;
}

function game(id: string) {
  return { provider: "igdb", id, title: `Game ${id}`, coverUrl: null };
}

afterAll(async () => {
  await pool.query("DELETE FROM boards WHERE public_id = ANY($1::text[])", [createdIds]);
  await pool.end();
});

describe("transactional picks", () => {
  it("prevents duplicate games, permits repeated nicknames, and reuses a removed slot", async () => {
    const b = await board();
    const first = await submitPick(b.publicId, { nickname: "Sam", note: " Great " }, game("1"));
    const second = await submitPick(b.publicId, { nickname: "Sam" }, game("2"));
    expect(first).toMatchObject({ status: "success", slotIndex: 0 });
    expect(second).toMatchObject({ status: "success", slotIndex: 1 });
    expect(await submitPick(b.publicId, { nickname: "Another" }, game("1"))).toEqual({ status: "duplicate" });
    if (first.status !== "success") throw new Error("Expected first pick");
    expect(await removePick(b.publicId, "invalid", first.pickId)).toEqual({ status: "unavailable" });
    const other = await board();
    expect(await getManagedBoard(b.publicId, other.managementToken)).toBeNull();
    expect((await getManagedBoard(b.publicId, b.managementToken))?.picks).toHaveLength(2);
    expect(await removePick(b.publicId, other.managementToken, first.pickId)).toEqual({ status: "unavailable" });
    expect(await removePick(other.publicId, other.managementToken, first.pickId)).toEqual({ status: "not_found" });
    expect(await removePick(b.publicId, b.managementToken, first.pickId)).toEqual({ status: "success" });
    expect(await submitPick(b.publicId, { nickname: "Sam" }, game("3"))).toMatchObject({ status: "success", slotIndex: 0 });
  });

  it("allows exactly one concurrent submission for the final slot", async () => {
    const b = await board();
    for (let i = 0; i < 11; i++) {
      expect((await submitPick(b.publicId, { nickname: "Sam" }, game(String(i)))).status).toBe("success");
    }
    const results = await Promise.all([
      submitPick(b.publicId, { nickname: "A" }, game("last-a")),
      submitPick(b.publicId, { nickname: "B" }, game("last-b")),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual(["full", "success"]);
    const count = await pool.query("SELECT count(*)::int AS count FROM picks p JOIN boards b ON p.board_id = b.id WHERE b.public_id = $1", [b.publicId]);
    expect(count.rows[0].count).toBe(12);
    const last = await pool.query("SELECT count(*)::int AS count FROM picks p JOIN boards b ON p.board_id = b.id WHERE b.public_id = $1 AND p.provider_game_id IN ($2, $3)", [b.publicId, "last-a", "last-b"]);
    expect(last.rows[0].count).toBe(1);
  });

  it("blocks submission and authorized removal after expiry", async () => {
    const b = await board();
    const pick = await submitPick(b.publicId, { nickname: "Sam" }, game("1"));
    if (pick.status !== "success") throw new Error("Expected pick");
    await pool.query("UPDATE boards SET created_at = now() - interval '2 years', expires_at = now() - interval '1 second' WHERE public_id = $1", [b.publicId]);
    expect(await getManagedBoard(b.publicId, b.managementToken)).toBeNull();
    expect(await submitPick(b.publicId, { nickname: "Sam" }, game("2"))).toEqual({ status: "unavailable" });
    expect(await removePick(b.publicId, b.managementToken, pick.pickId)).toEqual({ status: "unavailable" });
  });
});
