import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { clientKey } from "./rate-limit";

afterEach(() => vi.unstubAllEnvs());

describe("privacy-preserving rate limit identity", () => {
  it("uses a keyed and scoped hash of the Vercel-provided IP", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("RATE_LIMIT_SECRET", "a".repeat(32));
    const headers = new Headers({ "x-vercel-forwarded-for": "192.0.2.1", "x-forwarded-for": "198.51.100.1" });
    const key = clientKey("create", headers);
    expect(key).toMatch(/^[a-f0-9]{64}$/);
    expect(key).not.toContain("192.0.2.1");
    expect(clientKey("search", headers)).not.toBe(key);
    expect(() => clientKey("create", new Headers({ "x-vercel-forwarded-for": "bad" }))).toThrow();
  });

  it("does not trust forwarded headers in local mode and requires a secret", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("RATE_LIMIT_SECRET", "a".repeat(32));
    expect(clientKey("create", new Headers({ "x-vercel-forwarded-for": "192.0.2.1" }))).toBe(clientKey("create", new Headers()));
    vi.stubEnv("RATE_LIMIT_SECRET", "");
    expect(() => clientKey("create", new Headers())).toThrow();
  });
});
