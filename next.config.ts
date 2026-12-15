import type { NextConfig } from "next";
import { VICTORY_SONG } from "./src/lib/know-your-flag";

// Read when the server starts: restart `next dev` after changing NEXT_PUBLIC_SUPABASE_URL.
const supabaseHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;
  } catch {
    return null;
  }
})();

// PostHog (site analytics) is reached through this site's own /ingest path, so ad blockers and
// network filters that block posthog.com don't hide visitors. "eu" keeps the data in the EU.
// Read at build time, like NEXT_PUBLIC_POSTHOG_REGION in components/analytics/SiteAnalytics.tsx.
const posthogRegion = process.env.NEXT_PUBLIC_POSTHOG_REGION === "eu" ? "eu" : "us";

const nextConfig: NextConfig = {
  // Pages ship a prerendered shell; request-time parts (like which events are on
  // now, or a visitor's RSVP) stream in behind <Suspense>. See lib/events/queries.ts.
  cacheComponents: true,
  // Next's development badge, out of the bottom-left corner (where the Contact us button sits).
  devIndicators: { position: "bottom-right" },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Other sites can't show ours inside theirs, e.g. to trick an admin into clicking something.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      // The Victory Day song: kept by the browser, so it starts at once on the next page or visit.
      { source: VICTORY_SONG, headers: [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }] },
    ];
  },
  async rewrites() {
    return [
      // The Victory Day game, a static page in public/ (see lib/know-your-flag.ts).
      { source: "/know-your-flag", destination: "/know-your-flag/index.html" },
      { source: "/ingest/static/:path*", destination: `https://${posthogRegion}-assets.i.posthog.com/static/:path*` },
      { source: "/ingest/:path*", destination: `https://${posthogRegion}.i.posthog.com/:path*` },
    ];
  },
  images: {
    // Images uploaded in the admin panel (team portraits, event covers, galleries...) live in Supabase Storage.
    remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }] : [],
  },
};

export default nextConfig;
