import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../../server/catalog/igdb", () => ({
  CatalogBusyError: class CatalogBusyError extends Error {},
  searchGames: vi.fn(),
}));

import { CatalogBusyError, searchGames } from "../../../../server/catalog/igdb";
import { GET } from "./route";

describe("catalog search route", () => {
  beforeEach(() => vi.resetAllMocks());
  it("rejects short queries and returns normalized games", async () => {
    expect((await GET(new Request("http://localhost/api/catalog/search?q=a"))).status).toBe(400);
    vi.mocked(searchGames).mockResolvedValue([{ id: "7", title: "A game", coverUrl: null }]);
    const response = await GET(new Request("http://localhost/api/catalog/search?q=game"));
    expect(await response.json()).toEqual({ games: [{ id: "7", title: "A game", coverUrl: null }] });
  });
  it("maps throttling and failures to safe responses", async () => {
    vi.mocked(searchGames).mockRejectedValueOnce(new CatalogBusyError()).mockRejectedValueOnce(new Error("secret"));
    expect((await GET(new Request("http://localhost/api/catalog/search?q=game"))).status).toBe(429);
    const response = await GET(new Request("http://localhost/api/catalog/search?q=game"));
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).not.toContain("secret");
  });
});
