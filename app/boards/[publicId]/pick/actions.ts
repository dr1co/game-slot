"use server";

import { revalidatePath } from "next/cache";
import { validatePickInput } from "../../../../features/boards/picks";
import { CatalogBusyError, getGame } from "../../../../server/catalog/igdb";
import { submitPick } from "../../../../server/db/picks";

export type PickState = { status: "idle" | "error" | "success"; message: string };

export async function submitPickAction(publicId: string, _state: PickState, formData: FormData): Promise<PickState> {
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
    return { status: "error", message: error instanceof CatalogBusyError ? "Game search is busy. Please try again." : "We couldn't save your pick. Please try again." };
  }
}
