import { CatalogBusyError, searchGames } from "../../../../server/catalog/igdb";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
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
    return Response.json({ error: "Game search is unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
