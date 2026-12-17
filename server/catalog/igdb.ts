import "server-only";
import type { Game } from "../../features/catalog/types";
import { CatalogBusyError, withCatalogGate } from "./gate";

export class CatalogUnavailableError extends Error {}
export { CatalogBusyError };

type Token = { value: string; expiresAt: number };
let token: Token | undefined;
let tokenRequest: Promise<Token> | undefined;

async function request(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(5000) });
  } catch {
    throw new CatalogUnavailableError();
  }
}

async function getToken(): Promise<string> {
  if (token && token.expiresAt > Date.now()) return token.value;
  if (!tokenRequest) {
    tokenRequest = (async () => {
      const clientId = process.env.IGDB_CLIENT_ID;
      const secret = process.env.IGDB_CLIENT_SECRET;
      if (!clientId || !secret) throw new CatalogUnavailableError();
      const response = await request("https://id.twitch.tv/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: clientId, client_secret: secret, grant_type: "client_credentials" }),
      });
      if (!response.ok) throw new CatalogUnavailableError();
      const data = await response.json();
      if (typeof data.access_token !== "string" || !data.access_token || typeof data.expires_in !== "number" || data.expires_in <= 60) throw new CatalogUnavailableError();
      return { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
    })();
  }
  try {
    token = await tokenRequest;
    return token.value;
  } finally {
    tokenRequest = undefined;
  }
}

function normalize(value: unknown): Game | null {
  if (!value || typeof value !== "object") return null;
  const item = value as { id?: unknown; name?: unknown; cover?: { image_id?: unknown } };
  if (!Number.isSafeInteger(item.id) || (item.id as number) <= 0 || typeof item.name !== "string" || !item.name.trim() || [...item.name].length > 255) return null;
  const imageId = item.cover?.image_id;
  const coverUrl = typeof imageId === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(imageId)
    ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${imageId}.jpg`
    : null;
  return { id: String(item.id), title: item.name, coverUrl };
}

async function query(body: string): Promise<Game[]> {
  return withCatalogGate(async () => {
    const accessToken = await getToken();
    const response = await request("https://api.igdb.com/v4/games", {
      method: "POST",
      headers: { "Client-ID": process.env.IGDB_CLIENT_ID!, Authorization: `Bearer ${accessToken}`, "Content-Type": "text/plain" },
      body,
    });
    if (response.status === 401) token = undefined;
    if (response.status === 429) throw new CatalogBusyError();
    if (!response.ok) throw new CatalogUnavailableError();
    try {
      const data: unknown = await response.json();
      if (!Array.isArray(data)) throw new CatalogUnavailableError();
      return data.map(normalize).filter((game): game is Game => game !== null);
    } catch {
      throw new CatalogUnavailableError();
    }
  });
}

export async function searchGames(queryText: string): Promise<Game[]> {
  const text = queryText.trim();
  if (text.length < 2 || text.length > 100 || /[\u0000-\u001f\u007f]/.test(text)) return [];
  return query(`search ${JSON.stringify(text)}; fields name,cover.image_id; limit 10;`);
}

export async function getGame(id: string): Promise<Game | null> {
  if (!/^[1-9][0-9]{0,14}$/.test(id) || !Number.isSafeInteger(Number(id))) return null;
  const games = await query(`fields name,cover.image_id; where id = ${id}; limit 1;`);
  return games.find((game) => game.id === id) ?? null;
}
