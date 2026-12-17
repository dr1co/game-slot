import { consumeRateLimit } from "../../../../server/security/rate-limit";
import { logEvent } from "../../../../server/operations/log";
import { CatalogBusyError, searchGames } from "../../../../server/catalog/igdb";

export async function POST(request: Request) {
  try {
    const limit = await consumeRateLimit("search", request.headers);
    if (!limit.allowed) return Response.json({ error: "Too many searches. Please try again later." }, {
      status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" },
    });
  } catch {
    logEvent("error", "rate_limit_unavailable");
    return Response.json({ error: "Game search is unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  let query: unknown;
  try {
    const text = await request.text();
    if (text.length > 1024) return Response.json({ error: "Invalid search." }, { status: 400 });
    query = JSON.parse(text).query;
  } catch {
    return Response.json({ error: "Invalid search." }, { status: 400 });
  }
  if (typeof query !== "string") return Response.json({ error: "Invalid search." }, { status: 400 });
  if (query.trim().length < 2 || query.length > 100 || /[\u0000-\u001f\u007f]/.test(query)) {
    return Response.json({ error: "Enter 2 to 100 characters." }, { status: 400 });
  }
  try {
    const games = await searchGames(query);
    return Response.json({ games }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CatalogBusyError) {
      return Response.json({ error: "Search is busy. Please try again." }, { status: 429, headers: { "Retry-After": "1", "Cache-Control": "no-store" } });
    }
    logEvent("error", "catalog_search_failed");
    return Response.json({ error: "Game search is unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
