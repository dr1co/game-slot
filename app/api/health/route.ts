import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "../../../server/db/client";

export async function GET() {
  await connection();
  const required = [
    process.env.DATABASE_URL,
    process.env.IGDB_CLIENT_ID,
    process.env.IGDB_CLIENT_SECRET,
  ];
  if (required.some((value) => !value) ||
      Buffer.byteLength(process.env.RATE_LIMIT_SECRET ?? "") < 32 ||
      Buffer.byteLength(process.env.CRON_SECRET ?? "") < 32) {
    return Response.json({ status: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  try {
    // Resolve the required relations and connection without reading user records.
    await getDb().execute(sql`
      SELECT b.id, p.id, r.key, g.key FROM boards b, picks p, rate_limits r, catalog_gate g LIMIT 0
    `);
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
