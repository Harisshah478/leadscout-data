import { NextResponse, type NextRequest } from "next/server";
import cspHashes from "@/generated/csp-hashes.json";

const DIRECTIVES = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self' https://formspree.io https://vitals.vercel-insights.com",
  "form-action 'self' https://formspree.io",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

function hashesFor(pathname: string): string[] {
  const routes = cspHashes.routes as Record<string, string[]>;
  if (routes[pathname]) return routes[pathname];
  if (/^\/app\/lists\/[^/]+$/.test(pathname)) {
    return routes["/app/lists/[id]"]?.length
      ? routes["/app/lists/[id]"]
      : (routes["/app/lists"] ?? []);
  }
  return [];
}

export function proxy(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") return NextResponse.next();

  const hashes = [...new Set([...cspHashes.common, ...hashesFor(request.nextUrl.pathname)])];
  const scriptSrc = ["script-src 'self'", ...hashes.map((h) => `'sha256-${h}'`)].join(" ");
  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", `${scriptSrc}; ${DIRECTIVES}`);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
