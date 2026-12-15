import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { SETTINGS_TAG } from "@/lib/content/queries";
import { flagEventTimeLeft } from "@/lib/know-your-flag";
import { readFlagSwitch } from "./switch";

/**
 * Whether the event is on, for the prerendered pages: they're kept until the event ends, then
 * rendered again without it, or until an admin turns it on or off. (useFlagEvent covers pages already open, or served once more from cache.)
 */
export async function flagEventLive() {
  "use cache";
  const left = Math.ceil(flagEventTimeLeft() / 1000);
  if (left === 0) {
    cacheLife("max");
    return false;
  }
  cacheTag(SETTINGS_TAG);
  const on = await readFlagSwitch();
  // If the switch couldn't be read, carry on as planned but look again in a minute.
  cacheLife({ stale: 60, revalidate: on === null ? Math.min(60, left) : left, expire: left + 86_400 });
  return on !== false;
}
