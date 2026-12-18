import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("../../../server/db/client", () => ({ getDb: vi.fn() }));
import { getDb } from "../../../server/db/client";
import { GET } from "./route";

afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

describe("deployment health", () => {
  it("fails closed when required runtime configuration is missing", async () => {
    vi.stubEnv("DATABASE_URL", "");
    expect((await GET()).status).toBe(503);
    expect(getDb).not.toHaveBeenCalled();
  });

  it("checks database access without exposing its errors", async () => {
    for (const name of ["DATABASE_URL", "IGDB_CLIENT_ID", "IGDB_CLIENT_SECRET"]) vi.stubEnv(name, "configured");
    vi.stubEnv("RATE_LIMIT_SECRET", "a".repeat(32));
    vi.stubEnv("CRON_SECRET", "b".repeat(32));
    const execute = vi.fn().mockResolvedValueOnce({ rows: [] }).mockRejectedValueOnce(new Error("sensitive"));
    vi.mocked(getDb).mockReturnValue({ execute } as never);
    const healthy = await GET();
    expect(healthy.status).toBe(200);
    expect(healthy.headers.get("cache-control")).toBe("no-store");
    const failed = await GET();
    expect(failed.status).toBe(503);
    expect(JSON.stringify(await failed.json())).not.toContain("sensitive");
  });
});
