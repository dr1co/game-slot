"use server";

import { revalidatePath } from "next/cache";
import { removePick } from "../../../../server/db/picks";

export type RemoveState = { status: "idle" | "error" | "success"; message: string };

export async function removePickAction(publicId: string, token: string, _state: RemoveState, formData: FormData): Promise<RemoveState> {
  const pickId = formData.get("pickId");
  if (typeof pickId !== "string") return { status: "error", message: "Pick not found. Refresh and try again." };
  try {
    const result = await removePick(publicId, token, pickId);
    if (result.status === "success") {
      revalidatePath(`/boards/${publicId}`);
      revalidatePath("/manage/[publicId]/[token]", "page");
      return { status: "success", message: "Pick removed. The slot is open again." };
    }
    return { status: "error", message: result.status === "not_found" ? "That pick is no longer on this board." : "This management link is unavailable or has expired." };
  } catch {
    return { status: "error", message: "We couldn't remove this pick. Please try again." };
  }
}
