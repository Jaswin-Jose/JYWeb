import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";

/**
 * Completes every email / OAuth sign-in that lands back on the site.
 *
 * Supabase sends people here in two different shapes and which one you get
 * depends on the email template, so handle both:
 *
 *   ?code=…                      OAuth, and PKCE links that went via
 *                                /auth/v1/verify first
 *   ?token_hash=…&type=signup    the direct template
 *                                ({{ .TokenHash }}), which never touches
 *                                the verify endpoint
 *
 * Any failure redirects to /login with the real reason attached, because a
 * bare "?error=auth" makes an expired link and a wrong-browser link look
 * identical while needing completely different fixes.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // Supabase itself can bounce back an error (expired link, already used).
  const upstreamError =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (!upstreamError && (code || (tokenHash && type))) {
    const supabase = await createClient();

    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ type: type!, token_hash: tokenHash! });

    if (!error) return NextResponse.redirect(`${origin}${next}`);

    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`,
    );
  }

  return NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent(
      upstreamError ?? "That confirmation link was missing its token.",
    )}`,
  );
}
