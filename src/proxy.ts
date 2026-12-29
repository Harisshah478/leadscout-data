import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import cspHashes from "@/generated/csp-hashes.json";
import { GA_ID, isTracked } from "@/lib/analytics";
import { getSupabaseConfig } from "@/lib/supabase/config";

function hashesFor(pathname: string): string[] {
  const routes = cspHashes.routes as Record<string, string[]>;
  if (routes[pathname]) return routes[pathname];
  return routes["/_not-found"] ?? [];
}

/** List pages render per request, so their inline scripts can't be hashed at build time. */
function isRenderedPerRequest(pathname: string): boolean {
  return /^\/app\/lists\/[^/]+\/?$/.test(pathname);
}

function contentSecurityPolicy(pathname: string, nonce: string | null): string {
  const hashes = [...new Set([...cspHashes.common, ...hashesFor(pathname)])];
  const analytics = Boolean(GA_ID) && isTracked(pathname);
  const scriptSrc = [
    "script-src 'self'",
    ...(analytics ? ["https://www.googletagmanager.com"] : []),
    ...(nonce ? [`'nonce-${nonce}'`] : []),
    ...hashes.map((h) => `'sha256-${h}'`),
  ].join(" ");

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

  const measure = analytics
    ? " https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com"
    : "";

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    `img-src 'self' data:${measure}`,
    `${connect}${measure}`,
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

function isWorkspace(pathname: string): boolean {
  return isProtected(pathname) && !pathname.startsWith("/update-password");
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

  const nonce = isRenderedPerRequest(pathname) ? btoa(crypto.randomUUID()) : null;
  const policy = isProduction ? contentSecurityPolicy(pathname, nonce) : null;
  // Next reads the nonce from the request's policy and adds it to the scripts it renders.
  if (policy && nonce) request.headers.set("Content-Security-Policy", policy);

  function finalize(response: NextResponse): NextResponse {
    if (policy) {
      response.headers.set("Content-Security-Policy", policy);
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
  let aal: string | null = null;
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
      const claims = data.claims as { sub?: unknown; aal?: unknown };
      userId = typeof claims.sub === "string" ? claims.sub : null;
      aal = typeof claims.aal === "string" ? claims.aal : null;
    }
  } catch {
    userId = null;
    aal = null;
  }

  const authenticated = Boolean(userId);

  if (!authenticated) {
    if (isProtected(pathname)) return redirect(loginUrl(request));
    return next();
  }

  let profile: { role?: string; status?: string } | null = null;
  if (supabase && (isProtected(pathname) || AUTH_PAGES.has(pathname))) {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("role,status")
        .eq("id", userId)
        .maybeSingle();
      profile = (data as { role?: string; status?: string } | null) ?? null;
    } catch {
      profile = null;
    }
  }
  const locked = Boolean(profile?.status && profile.status !== "Active");

  // A password alone is not enough for accounts with an authenticator. The
  // database decides, because the factor list in the cookie can be edited.
  // /update-password is left out: password-reset links always start at aal1.
  let needsMfa = false;
  if (!locked && aal !== "aal2" && (isWorkspace(pathname) || AUTH_PAGES.has(pathname))) {
    try {
      const { data } = await supabase.rpc("session_ok");
      needsMfa = data !== true;
    } catch {
      needsMfa = true;
    }
  }
  if (needsMfa) {
    if (AUTH_PAGES.has(pathname)) return next();
    const url = loginUrl(request);
    url.searchParams.set("error", "mfa");
    return redirect(url);
  }

  if (isProtected(pathname) && locked) {
    if (supabase) {
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // The redirect below still blocks the protected route.
      }
    }
    const url = loginUrl(request);
    url.searchParams.set("error", "locked");
    return redirect(url);
  }

  if (AUTH_PAGES.has(pathname)) {
    if (locked) {
      if (pathname === "/login" && request.nextUrl.searchParams.get("error") === "locked") {
        return next();
      }
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      url.searchParams.set("error", "locked");
      return redirect(url);
    }
    const url = request.nextUrl.clone();
    url.pathname = "/app";
    url.search = "";
    return redirect(url);
  }

  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && supabase) {
    if (profile?.role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/app";
      url.search = "";
      return redirect(url);
    }
    let requireMfa = false;
    try {
      const { data } = await supabase
        .from("flags")
        .select("on")
        .eq("key", "requireMfaStaff")
        .maybeSingle();
      requireMfa = Boolean((data as { on?: boolean } | null)?.on);
    } catch {
      requireMfa = false;
    }
    if (requireMfa && aal !== "aal2") {
      const url = request.nextUrl.clone();
      url.pathname = "/app/settings";
      url.search = "";
      url.searchParams.set("tab", "security");
      url.searchParams.set("mfa", "required");
      return redirect(url);
    }
  }

  return next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
