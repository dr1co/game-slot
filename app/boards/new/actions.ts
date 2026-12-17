"use server";

import { validateBoardInput } from "../../../features/boards/rules";
import { createBoard } from "../../../server/db/boards";

export type CreateState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "created"; publicId: string; managementToken: string };

export async function createBoardAction(_state: CreateState, formData: FormData): Promise<CreateState> {
  const input = { title: formData.get("title"), description: formData.get("description") };
  try {
    validateBoardInput(input);
  } catch (error) {
    return { status: "error", message: error instanceof Error ? error.message : "Check your board details." };
  }
  try {
    const result = await createBoard(input);
    return { status: "created", ...result };
  } catch {
    return { status: "error", message: "We couldn't create your board. Please try again." };
  }
}
