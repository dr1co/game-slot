"use server";

import { headers } from "next/headers";
import { consumeRateLimit } from "../../../../server/security/rate-limit";
import { logEvent } from "../../../../server/operations/log";
import { revalidatePath } from "next/cache";
import { validatePickInput } from "../../../../features/boards/picks";
import { CatalogBusyError, getGame } from "../../../../server/catalog/igdb";
import { submitPick } from "../../../../server/db/picks";

export type PickState = { status: "idle" | "error" | "success"; message: string };

export async function submitPickAction(publicId: string, _state: PickState, formData: FormData): Promise<PickState> {
  try {
    const limit = await consumeRateLimit("submit", new Headers(await headers()));
    if (!limit.allowed) return { status: "error", message: "Too many picks submitted. Please try again later." };
  } catch {
    logEvent("error", "rate_limit_unavailable");
    return { status: "error", message: "Submissions are temporarily unavailable. Please try again." };
  }
  const input = { nickname: formData.get("nickname"), note: formData.get("note") };
  const gameId = formData.get("gameId");
  if (!validatePickInput(input) || typeof gameId !== "string" || !/^[1-9][0-9]{0,14}$/.test(gameId)) {
    return { status: "error", message: "Enter a nickname and select a game." };
  }
  try {
    const game = await getGame(gameId);
    if (!game) return { status: "error", message: "That game is no longer available. Please choose another." };
    const result = await submitPick(publicId, input, { provider: "igdb", ...game });
    switch (result.status) {
      case "success":
        revalidatePath(`/boards/${publicId}`);
        return { status: "success", message: "Slot filled. Nice pick!" };
      case "duplicate": return { status: "error", message: "This game is already on the board. Please choose another." };
      case "full": return { status: "error", message: "This board is full. Someone may have filled the last slot." };
      case "unavailable": return { status: "error", message: "This board is unavailable or has expired." };
      default: return { status: "error", message: "Please check your pick and try again." };
    }
  } catch (error) {
    logEvent("error", "pick_submit_failed");
    return { status: "error", message: error instanceof CatalogBusyError ? "Game search is busy. Please try again." : "We couldn't save your pick. Please try again." };
  }
}
