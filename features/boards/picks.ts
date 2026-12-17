export type PickInput = { nickname: unknown; note?: unknown };

export function validatePickInput(input: PickInput) {
  if (typeof input.nickname !== "string") return null;
  const nickname = input.nickname.trim();
  if (!nickname || [...nickname].length > 40) return null;
  if (input.note != null && typeof input.note !== "string") return null;
  const note = typeof input.note === "string" ? input.note.trim() : "";
  if ([...note].length > 280) return null;
  return { nickname, note: note || null };
}
