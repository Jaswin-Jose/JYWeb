import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the auth session on every request and guards the private areas.
 * Server Components cannot write cookies, so the refreshed token has to be
 * written here or members get silently logged out when their token expires.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  /**
   * getUser() above may have rotated the session, in which case setAll wrote
   * the new tokens onto `response`. A redirect built from scratch would throw
   * them away and eventually sign the member out — exactly what this file
   * exists to prevent — so carry the cookies across.
   */
  function redirectTo(pathname: string, withNext?: string) {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = "";
    if (withNext) url.searchParams.set("next", withNext);

    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  const path = request.nextUrl.pathname;
  const memberOnly = ["/chat", "/admin", "/blogs/new", "/account"];

  if (!user && memberOnly.some((p) => path.startsWith(p))) {
    return redirectTo("/login", path);
  }

  if (user && path.startsWith("/admin")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") return redirectTo("/");
  }

  return response;
}
