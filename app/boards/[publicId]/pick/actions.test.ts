import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("../../../../server/security/rate-limit", () => ({ consumeRateLimit: vi.fn(async () => ({ allowed: true, retryAfter: 0 })) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("../../../../server/catalog/igdb", () => ({
  CatalogBusyError: class CatalogBusyError extends Error {},
  getGame: vi.fn(),
}));
vi.mock("../../../../server/db/picks", () => ({ submitPick: vi.fn() }));

import { consumeRateLimit } from "../../../../server/security/rate-limit";
import { getGame } from "../../../../server/catalog/igdb";
import { submitPick } from "../../../../server/db/picks";
import { submitPickAction } from "./actions";

describe("contribution action", () => {
  beforeEach(() => { vi.resetAllMocks(); vi.mocked(consumeRateLimit).mockResolvedValue({ allowed: true, retryAfter: 0 }); });

  it("resolves the selected ID on the server and ignores submitted metadata", async () => {
    vi.mocked(getGame).mockResolvedValue({ id: "42", title: "Trusted title", coverUrl: null });
    vi.mocked(submitPick).mockResolvedValue({ status: "success", pickId: "id", slotIndex: 0 });
    const data = new FormData();
    data.set("nickname", "Sam");
    data.set("gameId", "42");
    data.set("title", "Forged title");
    const result = await submitPickAction("board", { status: "idle", message: "" }, data);
    expect(result.status).toBe("success");
    expect(submitPick).toHaveBeenCalledWith("board", { nickname: "Sam", note: null }, {
      provider: "igdb", id: "42", title: "Trusted title", coverUrl: null,
    });
  });

  it("rejects invalid game IDs without calling the catalog", async () => {
    const data = new FormData();
    data.set("nickname", "Sam");
    data.set("gameId", "42; fields *");
    expect((await submitPickAction("board", { status: "idle", message: "" }, data)).status).toBe("error");
    expect(getGame).not.toHaveBeenCalled();
  });
});
