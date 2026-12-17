import { Pool } from "pg";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { CatalogBusyError, withCatalogGate } from "../../server/catalog/gate";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required for integration tests.");
const pool = new Pool({ connectionString });

afterAll(async () => { await pool.end(); });

describe("shared catalog gate", () => {
  it("serializes competing requests and counts failed provider calls", async () => {
    await pool.query("DELETE FROM catalog_gate WHERE key = 'igdb'");
    let release!: () => void;
    let started!: () => void;
    const active = new Promise<void>((resolve) => { started = resolve; });
    const hold = new Promise<void>((resolve) => { release = resolve; });
    const first = withCatalogGate(async () => { started(); await hold; throw new Error("provider failed"); });
    const firstResult = first.catch((error) => error);
    await active;
    const second = withCatalogGate(async () => "unexpected");
    const secondResult = second.catch((error) => error);
    await new Promise((resolve) => setTimeout(resolve, 600));
    release();
    expect(await firstResult).toEqual(new Error("provider failed"));
    expect(await secondResult).toBeInstanceOf(CatalogBusyError);

    const row = await pool.query("SELECT last_request_at FROM catalog_gate WHERE key = 'igdb'");
    expect(Number.isFinite(row.rows[0].last_request_at.getTime())).toBe(true);
  });
});
