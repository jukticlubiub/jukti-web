import "server-only";
import { cacheLife } from "next/cache";
import { flagEventTimeLeft } from "@/lib/know-your-flag";

/**
 * Whether the event is on, for the prerendered pages: they're kept until the event ends, then
 * rendered again without it. (useFlagEvent covers pages already open, or served once more from cache.)
 */
export async function flagEventLive() {
  "use cache";
  const left = Math.ceil(flagEventTimeLeft() / 1000);
  if (left > 0) cacheLife({ stale: 60, revalidate: left, expire: left + 86_400 });
  else cacheLife("max");
  return left > 0;
}
