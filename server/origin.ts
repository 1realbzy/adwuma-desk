export const ORIGIN_TOKEN = "__ORIGIN__";
export const DEFAULT_PUBLIC_ORIGIN = "https://adwuma-desk.apps.grok.bot";

function firstHeaderValue(value: string | null): string {
  if (!value) {
    return "";
  }
  return value.split(",")[0]?.trim() ?? "";
}

function hostnameOf(host: string): string {
  if (host.startsWith("[")) {
    const end = host.indexOf("]");
    return (end >= 0 ? host.slice(0, end + 1) : host).toLowerCase();
  }
  return (host.split(":")[0] ?? host).toLowerCase();
}

export function isLoopbackHost(host: string): boolean {
  const name = hostnameOf(host);
  return name === "localhost" || name === "127.0.0.1" || name === "::1" || name === "[::1]";
}

export function isVercelAppHost(host: string): boolean {
  const name = hostnameOf(host);
  return name === "vercel.app" || name.endsWith(".vercel.app");
}

export function configuredPublicOrigin(): string {
  const raw = process.env.PUBLIC_ORIGIN?.trim() || DEFAULT_PUBLIC_ORIGIN;
  return raw.replace(/\/$/, "");
}

export function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = firstHeaderValue(request.headers.get("x-forwarded-host"));
  const hostHeader = firstHeaderValue(request.headers.get("host"));
  const candidate = forwardedHost || hostHeader || url.host;
  const forwardedProto = firstHeaderValue(request.headers.get("x-forwarded-proto"));

  if (candidate && isLoopbackHost(candidate)) {
    const proto = forwardedProto || (url.protocol === "https:" ? "https" : "http");
    return `${proto}://${candidate}`;
  }

  if (candidate && !isVercelAppHost(candidate)) {
    const proto = forwardedProto || "https";
    return `${proto}://${candidate}`;
  }

  if (!candidate && isLoopbackHost(url.host)) {
    return url.origin;
  }

  return configuredPublicOrigin();
}

export function rewriteOrigin(text: string, origin: string): string {
  return text.split(ORIGIN_TOKEN).join(origin);
}

export function corsHeaders(contentType: string): HeadersInit {
  return {
    "Content-Type": contentType,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Cache-Control": "no-store",
  };
}
