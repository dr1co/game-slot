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
