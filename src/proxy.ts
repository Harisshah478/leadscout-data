import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import cspHashes from "@/generated/csp-hashes.json";
import { getSupabaseConfig } from "@/lib/supabase/config";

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

function contentSecurityPolicy(pathname: string): string {
  const hashes = [...new Set([...cspHashes.common, ...hashesFor(pathname)])];
  const scriptSrc = ["script-src 'self'", ...hashes.map((h) => `'sha256-${h}'`)].join(" ");

  let connect = "connect-src 'self' https://formspree.io https://vitals.vercel-insights.com";
  const config = getSupabaseConfig();
  if (config) {
    try {
      const url = new URL(config.url);
      const ws = `${url.protocol === "http:" ? "ws:" : "wss:"}//${url.host}`;
      connect = `connect-src 'self' ${url.origin} ${ws} https://formspree.io https://vitals.vercel-insights.com`;
    } catch {
      // keep the default connect-src if the URL is malformed
    }
  }

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    connect,
    "form-action 'self' https://formspree.io",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");
}

type PendingCookie = { name: string; value: string; options: CookieOptions };

function applyPending(
  response: NextResponse,
  cookies: PendingCookie[],
  headers: Record<string, string>,
): NextResponse {
  for (const cookie of cookies) {
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  }
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}

const PROTECTED_PREFIXES = ["/app", "/admin", "/update-password"];
const AUTH_PAGES = new Set(["/login", "/signup"]);

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function loginUrl(request: NextRequest): URL {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return url;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProduction = process.env.NODE_ENV === "production";

  function finalize(response: NextResponse): NextResponse {
    if (isProduction) {
      response.headers.set("Content-Security-Policy", contentSecurityPolicy(pathname));
    }
    return response;
  }

  // The callback route exchanges the code/OTP and manages its own cookies.
  if (pathname.startsWith("/auth/")) {
    return finalize(NextResponse.next());
  }

  const config = getSupabaseConfig();
  let baseResponse: NextResponse | null = null;
  let pendingCookies: PendingCookie[] = [];
  let pendingHeaders: Record<string, string> = {};

  function redirect(url: URL): NextResponse {
    const response = NextResponse.redirect(url);
    applyPending(response, pendingCookies, pendingHeaders);
    return finalize(response);
  }

  function next(): NextResponse {
    const response = baseResponse ?? NextResponse.next({ request });
    baseResponse = null;
    return finalize(response);
  }

  if (!config) {
    if (isProtected(pathname)) return redirect(loginUrl(request));
    return next();
  }

  const hasAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));

  if (!hasAuthCookie) {
    if (isProtected(pathname)) return redirect(loginUrl(request));
    return next();
  }

  let userId: string | null = null;
  let supabase: ReturnType<typeof createServerClient> | null = null;

  supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        pendingCookies = cookiesToSet;
        pendingHeaders = headers ?? {};
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        baseResponse = NextResponse.next({ request });
        applyPending(baseResponse, pendingCookies, pendingHeaders);
      },
    },
  });

  try {
    const { data, error } = await supabase.auth.getClaims();
    if (!error && data?.claims) {
      userId = typeof data.claims.sub === "string" ? data.claims.sub : null;
    }
  } catch {
    userId = null;
  }

  const authenticated = Boolean(userId);

  if (!authenticated) {
    if (isProtected(pathname)) return redirect(loginUrl(request));
    return next();
  }

  if (AUTH_PAGES.has(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/app";
    url.search = "";
    return redirect(url);
  }

  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && supabase) {
    let isAdmin = false;
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      isAdmin = !error && (data as { role?: string } | null)?.role === "admin";
    } catch {
      isAdmin = false;
    }
    if (!isAdmin) {
      const url = request.nextUrl.clone();
      url.pathname = "/app";
      url.search = "";
      return redirect(url);
    }
  }

  return next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
