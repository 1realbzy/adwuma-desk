import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { nearestForwardedAddress } from "./server/rate-limit";
import {
  issueRouterSession,
  readRouterSessionCookie,
  requestIsHttps,
  routerSessionValid,
  sessionCookie,
} from "./server/router-session";

const ROUTER_PATHS = new Set([
  "/router/v1/chat/completions",
  "/router/v1/chat/completions/",
  "/router/v1/models",
  "/router/v1/models/",
]);

function isPagePath(pathname: string): boolean {
  if (pathname === "/" || pathname === "/index.html") {
    return true;
  }
  return /^\/offices\/(orc|gra|assembly|ssnit)(\/|\/index\.html)?$/.test(pathname);
}

function routerHeaders(request: NextRequest): Headers {
  const headers = new Headers(request.headers);
  headers.set("x-adwuma-client-ip", nearestForwardedAddress(request));
  return headers;
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;
  let response: NextResponse;
  if (ROUTER_PATHS.has(pathname)) {
    const headers = routerHeaders(request);
    if (pathname.endsWith("/")) {
      response = NextResponse.next({ request: { headers } });
    } else {
      const url = request.nextUrl.clone();
      url.pathname = `${pathname}/`;
      response = NextResponse.rewrite(url, { request: { headers } });
    }
  } else {
    response = NextResponse.next();
  }

  if (isPagePath(pathname)) {
    const existing = readRouterSessionCookie(request);
    if (!(await routerSessionValid(existing))) {
      response.headers.append("Set-Cookie", sessionCookie(await issueRouterSession(), requestIsHttps(request)));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/index.html",
    "/offices/orc",
    "/offices/orc/",
    "/offices/orc/index.html",
    "/offices/gra",
    "/offices/gra/",
    "/offices/gra/index.html",
    "/offices/assembly",
    "/offices/assembly/",
    "/offices/assembly/index.html",
    "/offices/ssnit",
    "/offices/ssnit/",
    "/offices/ssnit/index.html",
    "/router/v1/chat/completions",
    "/router/v1/chat/completions/",
    "/router/v1/models",
    "/router/v1/models/",
  ],
};
