import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

function safeNext(value: string | null, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const isRecovery = type === "recovery";
  const next = safeNext(url.searchParams.get("next"), isRecovery ? "/update-password" : "/app");

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(new URL("/login?error=config", url.origin));
  }

  let error: unknown = null;
  if (code) {
    const result = await supabase.auth.exchangeCodeForSession(code);
    error = result.error;
  } else if (tokenHash && type) {
    const result = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });
    error = result.error;
  } else {
    error = new Error("Missing authentication code");
  }

  if (error) {
    const dest = new URL("/login", url.origin);
    dest.searchParams.set("error", "link");
    if (url.searchParams.get("next")) {
      dest.searchParams.set("next", next);
    }
    return NextResponse.redirect(dest);
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
