// Loaded only by the Playwright test server; never imported by the application.
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input.url;
  if (url === "https://id.twitch.tv/oauth2/token") {
    return Response.json({ access_token: "fixture-token", expires_in: 3600 });
  }
  if (url === "https://api.igdb.com/v4/games") {
    const body = String(init?.body ?? "");
    if (body.includes("where id = 42;") || body.toLowerCase().includes("search") && body.toLowerCase().includes("fixture")) {
      return Response.json([{ id: 42, name: "Fixture Quest", cover: { image_id: "co_fixture" } }]);
    }
    return Response.json([]);
  }
  return originalFetch(input, init);
};
