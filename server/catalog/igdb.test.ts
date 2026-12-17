import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("./gate", () => ({
  CatalogBusyError: class CatalogBusyError extends Error {},
  withCatalogGate: (fn: () => Promise<unknown>) => fn(),
}));

describe("IGDB adapter", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("IGDB_CLIENT_ID", "test-client");
    vi.stubEnv("IGDB_CLIENT_SECRET", "test-secret");
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("normalizes fixtures, escapes search, and only constructs IGDB cover URLs", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ access_token: "token", expires_in: 3600 }))
      .mockResolvedValueOnce(Response.json([
        { id: 42, name: "Game", cover: { image_id: "co123" } },
        { id: 43, name: "No art", cover: { image_id: "../evil" } },
        { id: 0, name: "Bad" },
      ]));
    vi.stubGlobal("fetch", fetchMock);
    const { searchGames } = await import("./igdb");
    const results = await searchGames('a"; fields *');
    expect(results).toEqual([
      { id: "42", title: "Game", coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big/co123.jpg" },
      { id: "43", title: "No art", coverUrl: null },
    ]);
    expect(fetchMock.mock.calls[1][1].body).toContain('search "a\\\"; fields *";');
  });

  it("resolves only valid IDs and returns no match for invalid IDs", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ access_token: "token", expires_in: 3600 }))
      .mockResolvedValueOnce(Response.json([{ id: 22, name: "Chosen" }]));
    vi.stubGlobal("fetch", fetchMock);
    const { getGame } = await import("./igdb");
    expect(await getGame("1; fields *")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await getGame("22")).toEqual({ id: "22", title: "Chosen", coverUrl: null });
  });

  it("reports provider failures and throttling", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(Response.json({ access_token: "token", expires_in: 3600 }))
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockRejectedValueOnce(new Error("offline")));
    const { searchGames, CatalogBusyError, CatalogUnavailableError } = await import("./igdb");
    await expect(searchGames("game")).rejects.toBeInstanceOf(CatalogBusyError);
    await expect(searchGames("game")).rejects.toBeInstanceOf(CatalogUnavailableError);
  });
});
