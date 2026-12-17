import { createHash, timingSafeEqual } from "node:crypto";
import { cleanupExpired } from "../../../../server/operations/cleanup";
import { logEvent } from "../../../../server/operations/log";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  if (!secret || Buffer.byteLength(secret) < 32) return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  const actual = createHash("sha256").update(authorization).digest();
  const expected = createHash("sha256").update(`Bearer ${secret}`).digest();
  if (!timingSafeEqual(actual, expected)) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const result = await cleanupExpired();
    const counts = { boards: result.boards, limits: result.limits };
    logEvent(result.backlog ? "error" : "info", result.backlog ? "cleanup_backlog" : "cleanup_complete", counts);
    return Response.json({ ...counts, backlog: result.backlog }, {
      status: result.backlog ? 503 : 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    logEvent("error", "cleanup_failed");
    return Response.json({ error: "Cleanup failed." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
