import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { sql } from "drizzle-orm";
import { getDb } from "../db/client";

const policies = {
  create: { max: 5, seconds: 3600 },
  submit: { max: 20, seconds: 3600 },
  search: { max: 60, seconds: 60 },
} as const;

export type RateLimitScope = keyof typeof policies;

export function clientKey(scope: RateLimitScope, headers: Headers): string {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("Rate limit configuration unavailable");
  let client: string;
  if (process.env.VERCEL === "1") {
    const raw = headers.get("x-vercel-forwarded-for")?.trim() ?? "";
    const type = isIP(raw);
    if (!type) throw new Error("Client address unavailable");
    client = type === 6 ? new URL(`http://[${raw}]/`).hostname : raw;
  } else if (process.env.NODE_ENV !== "production" || process.env.RATE_LIMIT_LOCAL_MODE === "1" && process.env.CI === "true") {
    // Local and CI clients intentionally share a bucket; forwarded headers are not trusted.
    client = "local";
  } else {
    throw new Error("Trusted client address unavailable");
  }
  return createHmac("sha256", secret).update(scope).update("\0").update(client).digest("hex");
}

export async function consumeRateLimit(scope: RateLimitScope, headers: Headers): Promise<{ allowed: boolean; retryAfter: number }> {
  const key = clientKey(scope, headers);
  const { max, seconds } = policies[scope];
  const result = await getDb().execute(sql`
    INSERT INTO rate_limits (key, count, expires_at)
    VALUES (${key}, 1, clock_timestamp() + (${seconds} * interval '1 second'))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.expires_at <= clock_timestamp() THEN 1 ELSE LEAST(rate_limits.count, ${max}) + 1 END,
      expires_at = CASE WHEN rate_limits.expires_at <= clock_timestamp()
        THEN clock_timestamp() + (${seconds} * interval '1 second') ELSE rate_limits.expires_at END
    RETURNING count, GREATEST(1, CEIL(EXTRACT(EPOCH FROM (expires_at - clock_timestamp()))))::int AS retry_after
  `);
  const row = result.rows[0] as { count: number; retry_after: number };
  return { allowed: row.count <= max, retryAfter: row.retry_after };
}
