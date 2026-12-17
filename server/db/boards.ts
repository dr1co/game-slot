import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { boardExpiry, DEFAULT_CAPACITY, validateBoardInput, type BoardInput } from "../../features/boards/rules";
import { getDb } from "./client";
import { boards } from "./schema";

export async function createBoard(input: BoardInput) {
  const { title, description } = validateBoardInput(input);
  const createdAt = new Date();
  const publicId = randomBytes(24).toString("base64url");
  const managementToken = randomBytes(32).toString("base64url");
  const managementTokenHash = createHash("sha256").update(managementToken).digest("hex");
  await getDb().insert(boards).values({
    publicId, managementTokenHash, title, description,
    capacity: DEFAULT_CAPACITY, createdAt, expiresAt: boardExpiry(createdAt),
  });
  return { publicId, managementToken };
}

export async function getPublicBoard(publicId: string) {
  const [board] = await getDb().select({
    publicId: boards.publicId,
    title: boards.title,
    description: boards.description,
    capacity: boards.capacity,
    createdAt: boards.createdAt,
    expiresAt: boards.expiresAt,
  }).from(boards).where(and(eq(boards.publicId, publicId), gt(boards.expiresAt, new Date()))).limit(1);
  return board ?? null;
}

export async function getBoardWithPicks(publicId: string) {
  const { picks } = await import("./schema");
  const rows = await getDb().select({
    publicId: boards.publicId,
    title: boards.title,
    description: boards.description,
    capacity: boards.capacity,
    expiresAt: boards.expiresAt,
    pickId: picks.id,
    slotIndex: picks.slotIndex,
    gameTitle: picks.gameTitle,
    coverUrl: picks.coverUrl,
    nickname: picks.nickname,
    note: picks.note,
  }).from(boards)
    .leftJoin(picks, eq(picks.boardId, boards.id))
    .where(and(eq(boards.publicId, publicId), gt(boards.expiresAt, new Date())));
  if (!rows.length) return null;
  const { title, description, capacity, expiresAt } = rows[0];
  return {
    publicId, title, description, capacity, expiresAt,
    picks: rows.filter((row) => row.pickId !== null).map((row) => ({
      id: row.pickId!, slotIndex: row.slotIndex!, title: row.gameTitle!,
      coverUrl: row.coverUrl, nickname: row.nickname!, note: row.note,
    })),
  };
}
