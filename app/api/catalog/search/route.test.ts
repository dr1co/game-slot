import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("../../../../server/security/rate-limit", () => ({ consumeRateLimit: vi.fn(async () => ({ allowed: true, retryAfter: 0 })) }));
vi.mock("../../../../server/catalog/igdb", () => ({
  CatalogBusyError: class CatalogBusyError extends Error {},
  searchGames: vi.fn(),
}));

import { consumeRateLimit } from "../../../../server/security/rate-limit";
import { CatalogBusyError, searchGames } from "../../../../server/catalog/igdb";
import { POST } from "./route";

function search(query: string) { return new Request("http://localhost/api/catalog/search", { method: "POST", body: JSON.stringify({ query }) }); }

describe("catalog search route", () => {
  beforeEach(() => { vi.resetAllMocks(); vi.mocked(consumeRateLimit).mockResolvedValue({ allowed: true, retryAfter: 0 }); });
  it("rejects short queries and returns normalized games", async () => {
    expect((await POST(search("a"))).status).toBe(400);
    vi.mocked(searchGames).mockResolvedValue([{ id: "7", title: "A game", coverUrl: null }]);
    const response = await POST(search("game"));
    expect(await response.json()).toEqual({ games: [{ id: "7", title: "A game", coverUrl: null }] });
  });
  it("returns a retry delay when the client limit is reached", async () => {
    vi.mocked(consumeRateLimit).mockResolvedValueOnce({ allowed: false, retryAfter: 12 });
    const response = await POST(search("game"));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("12");
    expect(searchGames).not.toHaveBeenCalled();
  });
  it("maps throttling and failures to safe responses", async () => {
    vi.mocked(searchGames).mockRejectedValueOnce(new CatalogBusyError()).mockRejectedValueOnce(new Error("secret"));
    expect((await POST(search("game"))).status).toBe(429);
    const response = await POST(search("game"));
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).not.toContain("secret");
  });
});
