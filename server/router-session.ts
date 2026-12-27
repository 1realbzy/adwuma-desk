import { configuredPublicOrigin, isLoopbackHost } from "./origin";

export const ROUTER_SESSION_COOKIE = "adwuma_router";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function bytesToBase64Url(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let binary = "";
  for (const value of view) {
    binary += String.fromCharCode(value);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function timingSafeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) {
    return false;
  }
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

async function sessionKey(): Promise<CryptoKey> {
  const material =
    process.env.ROUTER_SESSION_SECRET?.trim() ||
    process.env.GROQ_API_KEY?.trim() ||
    process.env.OPENROUTER_API_KEY?.trim() ||
    "adwuma-desk-local-router-session";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`adwuma-router:${material}`));
  return crypto.subtle.importKey("raw", digest, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

async function sign(payload: string): Promise<string> {
  const key = await sessionKey();
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return bytesToBase64Url(signature);
}

function randomNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes.buffer);
}

export async function issueRouterSession(now = Date.now()): Promise<string> {
  const payload = `v1.${now + SESSION_TTL_MS}.${randomNonce()}`;
  return `${payload}.${await sign(payload)}`;
}

export async function routerSessionValid(token: string | undefined, now = Date.now()): Promise<boolean> {
  if (!token) {
    return false;
  }
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    return false;
  }
  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || expiresAt <= now) {
    return false;
  }
  const payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
  const expected = await sign(payload);
  return timingSafeEqual(parts[3] ?? "", expected);
}

export function readRouterSessionCookie(request: Request): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) {
    return undefined;
  }
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === ROUTER_SESSION_COOKIE) {
      return rest.join("=");
    }
  }
  return undefined;
}

export function allowedBrowserOrigin(origin: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.origin !== origin) {
    return false;
  }
  if (origin === configuredPublicOrigin()) {
    return true;
  }
  return (parsed.protocol === "http:" || parsed.protocol === "https:") && isLoopbackHost(parsed.host);
}

export function routerCorsHeaders(request: Request, contentType: string): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const origin = request.headers.get("origin");
  if (origin && allowedBrowserOrigin(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
  }
  return headers;
}

export function requestIsHttps(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded) {
    return forwarded === "https";
  }
  return new URL(request.url).protocol === "https:";
}

export async function routerCallerAllowed(request: Request): Promise<boolean> {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }
  const origin = request.headers.get("origin");
  if (!fetchSite) {
    if (!origin || origin === "null" || !allowedBrowserOrigin(origin)) {
      return false;
    }
  } else if (origin && origin !== "null" && !allowedBrowserOrigin(origin)) {
    return false;
  }
  return routerSessionValid(readRouterSessionCookie(request));
}

export function sessionCookie(token: string, secure: boolean): string {
  const parts = [
    `${ROUTER_SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}
