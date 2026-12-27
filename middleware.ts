import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ROUTER_PATHS = new Set(["/router/v1/chat/completions", "/router/v1/models"]);

export function middleware(request: NextRequest): NextResponse {
  const pathname = request.nextUrl.pathname;
  if (ROUTER_PATHS.has(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = `${pathname}/`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/router/v1/chat/completions", "/router/v1/models"],
};
