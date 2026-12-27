type Bucket = {
  count: number;
  tokens: number;
  resetAt: number;
};

const ipBuckets = new Map<string, Bucket>();
let dayStamp = "";
let dayCount = 0;
let dayTokens = 0;

const MAX_TRACKED_IPS = 4_000;

export type RateLimitConfig = {
  perIpPerHour: number;
  perDay: number;
  tokensPerDay: number;
};

export const DEFAULT_LIMITS: RateLimitConfig = {
  perIpPerHour: 40,
  perDay: 400,
  tokensPerDay: 400_000,
};

function hourWindow(now: number): number {
  return now + 60 * 60 * 1000;
}

function todayStamp(now: Date): string {
  return now.toISOString().slice(0, 10);
}

function pruneBuckets(now: number): void {
  for (const [ip, bucket] of ipBuckets) {
    if (bucket.resetAt <= now) {
      ipBuckets.delete(ip);
    }
  }
  if (ipBuckets.size <= MAX_TRACKED_IPS) {
    return;
  }
  const overflow = ipBuckets.size - MAX_TRACKED_IPS;
  let removed = 0;
  for (const ip of ipBuckets.keys()) {
    ipBuckets.delete(ip);
    removed += 1;
    if (removed >= overflow) {
      break;
    }
  }
}

function usableAddress(value: string): boolean {
  return value.length > 0 && value.length <= 64 && !value.includes(" ");
}

export function clientIp(request: Request): string {
  const stamped = request.headers.get("x-adwuma-client-ip")?.trim() ?? "";
  if (usableAddress(stamped)) {
    return stamped;
  }
  const realIp = request.headers.get("x-real-ip")?.trim() ?? "";
  if (usableAddress(realIp)) {
    return realIp;
  }
  return "local";
}

export function nearestForwardedAddress(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim() ?? "";
  if (usableAddress(realIp)) {
    return realIp;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter((hop) => usableAddress(hop));
    const nearest = hops.at(-1);
    if (nearest) {
      return nearest;
    }
  }
  return "local";
}

export function trackedIpCount(): number {
  return ipBuckets.size;
}

export function checkRateLimit(
  ip: string,
  estimatedTokens: number,
  limits: RateLimitConfig = DEFAULT_LIMITS,
  now = Date.now(),
): { ok: true } | { ok: false; reason: string } {
  pruneBuckets(now);

  const day = todayStamp(new Date(now));
  if (day !== dayStamp) {
    dayStamp = day;
    dayCount = 0;
    dayTokens = 0;
  }
  if (dayCount >= limits.perDay || dayTokens + estimatedTokens > limits.tokensPerDay) {
    return {
      ok: false,
      reason:
        "Today's free allowance on this site is used up. To keep going, add your own key in AI model settings.",
    };
  }

  const current = ipBuckets.get(ip);
  if (!current || current.resetAt <= now) {
    ipBuckets.set(ip, { count: 1, tokens: estimatedTokens, resetAt: hourWindow(now) });
    dayCount += 1;
    dayTokens += estimatedTokens;
    return { ok: true };
  }
  if (current.count >= limits.perIpPerHour) {
    return {
      ok: false,
      reason:
        "This visitor has used the free hourly allowance. To keep going, add your own key in AI model settings.",
    };
  }
  current.count += 1;
  current.tokens += estimatedTokens;
  dayCount += 1;
  dayTokens += estimatedTokens;
  return { ok: true };
}

export function resetRateLimitForTests(): void {
  ipBuckets.clear();
  dayStamp = "";
  dayCount = 0;
  dayTokens = 0;
}
