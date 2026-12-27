import { afterEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  clientIp,
  nearestForwardedAddress,
  resetRateLimitForTests,
  trackedIpCount,
} from "../server/rate-limit";

afterEach(() => {
  resetRateLimitForTests();
});

describe("router rate limit identity", () => {
  it("ignores a client-supplied forwarded address unless the host stamped it", () => {
    const request = new Request("http://127.0.0.1:3000/router/v1/chat/completions", {
      headers: {
        "x-forwarded-for": "203.0.113.9, 198.51.100.20",
      },
    });
    expect(clientIp(request)).toBe("local");
    expect(nearestForwardedAddress(request)).toBe("198.51.100.20");
  });

  it("uses the address stamped by the site host", () => {
    const request = new Request("http://127.0.0.1:3000/router/v1/chat/completions", {
      headers: {
        "x-adwuma-client-ip": "198.51.100.44",
        "x-forwarded-for": "203.0.113.9",
      },
    });
    expect(clientIp(request)).toBe("198.51.100.44");
  });

  it("drops expired visitor buckets", () => {
    const start = Date.parse("2026-12-27T10:00:00.000Z");
    expect(checkRateLimit("198.51.100.20", 10, undefined, start).ok).toBe(true);
    expect(trackedIpCount()).toBe(1);
    expect(checkRateLimit("198.51.100.21", 10, undefined, start + 60 * 60 * 1000 + 1).ok).toBe(true);
    expect(trackedIpCount()).toBe(1);
  });
});
