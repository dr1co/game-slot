"use server";

import { headers } from "next/headers";
import { consumeRateLimit } from "../../../server/security/rate-limit";
import { logEvent } from "../../../server/operations/log";
import { validateBoardInput } from "../../../features/boards/rules";
import { createBoard } from "../../../server/db/boards";

export type CreateState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "created"; publicId: string; managementToken: string };

export async function createBoardAction(_state: CreateState, formData: FormData): Promise<CreateState> {
  try {
    const limit = await consumeRateLimit("create", new Headers(await headers()));
    if (!limit.allowed) return { status: "error", message: "Too many boards created. Please try again later." };
  } catch {
    logEvent("error", "rate_limit_unavailable");
    return { status: "error", message: "Board creation is temporarily unavailable. Please try again." };
  }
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
    logEvent("error", "board_create_failed");
    return { status: "error", message: "We couldn't create your board. Please try again." };
  }
}
