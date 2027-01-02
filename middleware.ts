import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { isAllowedMutationOrigin } from "@/lib/request-security";

function secure(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return response;
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;

  // Cookie-authenticated mutation endpoints must not accept cross-site browser requests.
  if (
    pathname.startsWith("/api/") &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
    !isAllowedMutationOrigin(
      request.headers.get("origin"),
      request.headers.get("sec-fetch-site"),
      request.nextUrl.origin
    )
  ) {
    return secure(NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 }));
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    if (pathname.startsWith("/api/")) {
      return secure(NextResponse.json({ error: "Authentication service is not configured." }, { status: 503 }));
    }
    if (pathname === "/login" || pathname === "/privacy" || pathname.startsWith("/auth/")) return secure(response);
    return secure(NextResponse.redirect(new URL("/login?error=configuration", request.url)));
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      }
    }
  });

  const { data: { user } } = await supabase.auth.getUser();
  const isLogin = pathname === "/login";
  const isAuthRoute = pathname.startsWith("/auth/");
  const isPublicPage = pathname === "/privacy";

  if (!user && pathname.startsWith("/api/")) {
    return secure(NextResponse.json({ error: "Please sign in to use this workspace." }, { status: 401 }));
  }
  if (!user && !isLogin && !isAuthRoute && !isPublicPage) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
    return secure(NextResponse.redirect(loginUrl));
  }
  if (user && isLogin) return secure(NextResponse.redirect(new URL("/", request.url)));

  return secure(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
