export const DEFAULT_TITLE = "12 for 12 challenge";
export const DEFAULT_DESCRIPTION = "12 months to play 12 games, recommended by 12 friends.";
export const DEFAULT_CAPACITY = 12;

export type BoardInput = { title: unknown; description?: unknown };

export function validateBoardInput(input: BoardInput) {
  if (typeof input.title !== "string") throw new Error("Title is required.");
  const title = input.title.trim();
  if (!title || [...title].length > 100) throw new Error("Title must be between 1 and 100 characters.");
  if (input.description != null && typeof input.description !== "string") {
    throw new Error("Description must be text.");
  }
  const description = typeof input.description === "string" ? input.description.trim() : "";
  if ([...description].length > 280) throw new Error("Description must be at most 280 characters.");
  return { title, description: description || null };
}

export function boardExpiry(createdAt: Date): Date {
  const year = createdAt.getUTCFullYear() + 1;
  const month = createdAt.getUTCMonth();
  const day = Math.min(createdAt.getUTCDate(), new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
  return new Date(Date.UTC(year, month, day, createdAt.getUTCHours(), createdAt.getUTCMinutes(), createdAt.getUTCSeconds(), createdAt.getUTCMilliseconds()));
}
