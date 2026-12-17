import "server-only";

type Event = "board_create_failed" | "pick_submit_failed" | "catalog_search_failed" | "cleanup_failed" | "cleanup_complete" | "cleanup_backlog" | "rate_limit_unavailable";

export function logEvent(level: "info" | "error", event: Event, counts?: { boards: number; limits: number }) {
  const record = { event, ...(counts ?? {}) };
  if (level === "error") console.error(JSON.stringify(record));
  else console.info(JSON.stringify(record));
}
