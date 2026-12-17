import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("../../../../server/operations/cleanup", () => ({ cleanupExpired: vi.fn() }));
vi.mock("../../../../server/operations/log", () => ({ logEvent: vi.fn() }));
import { cleanupExpired } from "../../../../server/operations/cleanup";
import { GET } from "./route";

afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

describe("cleanup endpoint", () => {
  it("rejects unauthenticated requests and missing configuration", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await GET(new Request("http://localhost/api/internal/cleanup"))).status).toBe(503);
    vi.stubEnv("CRON_SECRET", "a".repeat(32));
    expect((await GET(new Request("http://localhost/api/internal/cleanup", { headers: { authorization: "Bearer wrong" } }))).status).toBe(401);
    expect(cleanupExpired).not.toHaveBeenCalled();
  });
  it("returns counts and signals backlog for an authorized request", async () => {
    vi.stubEnv("CRON_SECRET", "a".repeat(32));
    vi.mocked(cleanupExpired).mockResolvedValue({ boards: 5000, limits: 0, backlog: true });
    const response = await GET(new Request("http://localhost/api/internal/cleanup", { headers: { authorization: `Bearer ${"a".repeat(32)}` } }));
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
