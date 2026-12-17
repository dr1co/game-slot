import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { validatePickInput, type PickInput } from "../../features/boards/picks";
import { getDb } from "./client";
import { boards, picks } from "./schema";

// This data must be resolved by the server-side catalog adapter, never from form fields.
export type CatalogGame = {
  provider: string;
  id: string;
  title: string;
  coverUrl: string | null;
};

type SubmissionResult =
  | { status: "success"; pickId: string; slotIndex: number }
  | { status: "invalid" | "unavailable" | "duplicate" | "full" };

export async function submitPick(publicId: string, input: PickInput, game: CatalogGame): Promise<SubmissionResult> {
  const text = validatePickInput(input);
  if (!text || !game.provider || [...game.provider].length > 32 ||
      !game.id || [...game.id].length > 128 || !game.title.trim() ||
      [...game.title].length > 255) return { status: "invalid" };

  return getDb().transaction(async (tx) => {
    const [board] = await tx.select().from(boards).where(eq(boards.publicId, publicId)).for("update");
    if (!board || board.expiresAt.getTime() <= Date.now()) return { status: "unavailable" };

    const existing = await tx.select({
      slotIndex: picks.slotIndex,
      provider: picks.provider,
      providerGameId: picks.providerGameId,
    }).from(picks).where(eq(picks.boardId, board.id));

    if (existing.some((pick) => pick.provider === game.provider && pick.providerGameId === game.id)) {
      return { status: "duplicate" };
    }
    const occupied = new Set(existing.map((pick) => pick.slotIndex));
    let slotIndex = 0;
    while (slotIndex < board.capacity && occupied.has(slotIndex)) slotIndex++;
    if (slotIndex >= board.capacity) return { status: "full" };

    const [pick] = await tx.insert(picks).values({
      boardId: board.id,
      slotIndex,
      provider: game.provider,
      providerGameId: game.id,
      gameTitle: game.title,
      coverUrl: game.coverUrl,
      ...text,
    }).returning({ id: picks.id });
    return { status: "success", pickId: pick.id, slotIndex };
  });
}

type RemovalResult = { status: "success" | "unavailable" | "not_found" };

export async function removePick(publicId: string, token: string, pickId: string): Promise<RemovalResult> {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pickId)) {
    return { status: "unavailable" };
  }
  const tokenHash = createHash("sha256").update(token).digest();

  return getDb().transaction(async (tx) => {
    const [board] = await tx.select().from(boards).where(eq(boards.publicId, publicId)).for("update");
    if (!board || board.expiresAt.getTime() <= Date.now()) return { status: "unavailable" };
    const storedHash = Buffer.from(board.managementTokenHash, "hex");
    if (storedHash.length !== tokenHash.length || !timingSafeEqual(storedHash, tokenHash)) {
      return { status: "unavailable" };
    }
    const deleted = await tx.delete(picks).where(and(eq(picks.boardId, board.id), eq(picks.id, pickId))).returning({ id: picks.id });
    return { status: deleted.length ? "success" : "not_found" };
  });
}
