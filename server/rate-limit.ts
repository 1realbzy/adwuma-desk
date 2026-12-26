type Bucket = {
  count: number;
  tokens: number;
  resetAt: number;
};

const ipBuckets = new Map<string, Bucket>();
let dayStamp = "";
let dayCount = 0;
let dayTokens = 0;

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

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  return request.headers.get("x-real-ip") ?? "local";
}

export function checkRateLimit(
  ip: string,
  estimatedTokens: number,
  limits: RateLimitConfig = DEFAULT_LIMITS,
  now = Date.now(),
): { ok: true } | { ok: false; reason: string } {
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
