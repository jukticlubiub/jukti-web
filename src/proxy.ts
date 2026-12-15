import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { readFlagSwitch } from "@/lib/flag-game/switch";
import { FLAG_GAME_PATH, flagEventTimeLeft } from "@/lib/know-your-flag";
import { supabaseEnv } from "@/lib/supabase/config";

/** The event's switch, asked for at most every 10 seconds per server: open games check in far more often. */
let flagSwitch = { on: true, until: 0 };
async function flagEventOn() {
  if (flagEventTimeLeft() === 0) return false;
  if (Date.now() >= flagSwitch.until) {
    flagSwitch.until = Date.now() + 10_000; // others carry on with the last answer meanwhile
    flagSwitch = { on: (await readFlagSwitch()) ?? flagSwitch.on, until: Date.now() + 10_000 };
  }
  return flagSwitch.on;
}

/**
 * Keeps the visitor's Supabase session fresh: an expired access token is refreshed
 * here and the new cookies are written to both the request (for this render) and
 * the response (for the browser). Runs only on routes that read the session.
 */
export async function proxy(request: NextRequest) {
  // The Victory Day game: once the event is over or turned off, everything under it leads home. Its players
  // have no site session, so there's nothing to refresh here.
  const { pathname } = request.nextUrl;
  if (pathname === FLAG_GAME_PATH || pathname.startsWith(`${FLAG_GAME_PATH}/`)) {
    if (await flagEventOn()) return NextResponse.next();
    return NextResponse.redirect(new URL("/", request.url), 303);
  }

  if (!supabaseEnv) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });

  // Verifies the session and refreshes it if needed.
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/events/:path*", "/helpline/:path*", "/admin/:path*", "/auth/:path*", "/join", "/account/:path*", "/members/:path*", "/know-your-flag/:path*"],
};
