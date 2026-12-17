import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { getBoardWithPicks } from "./boards";
import { getDb } from "./client";
import { boards } from "./schema";

export function matchesManagementToken(token: string, storedHash: string) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const actual = createHash("sha256").update(token).digest();
  const expected = Buffer.from(storedHash, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function getManagedBoard(publicId: string, token: string) {
  const [board] = await getDb().select({ tokenHash: boards.managementTokenHash, expiresAt: boards.expiresAt })
    .from(boards).where(eq(boards.publicId, publicId)).limit(1);
  if (!board || board.expiresAt.getTime() <= Date.now() || !matchesManagementToken(token, board.tokenHash)) return null;
  return getBoardWithPicks(publicId);
}
