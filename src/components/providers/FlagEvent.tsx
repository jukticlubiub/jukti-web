"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { flagEventTimeLeft } from "@/lib/know-your-flag";

const LiveAtRender = createContext(false);

/** `live`: whether the event was on when the page was rendered (see flagEventLive). */
export function FlagEventProvider({ live, children }: { live: boolean; children: React.ReactNode }) {
  return <LiveAtRender value={live}>{children}</LiveAtRender>;
}

/** Longest delay setTimeout can hold. */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

function atEventEnd(onEnd: () => void) {
  const left = flagEventTimeLeft();
  if (left === 0) return () => {};
  const timer = window.setTimeout(onEnd, Math.min(left + 50, MAX_TIMEOUT_MS));
  return () => window.clearTimeout(timer);
}

/**
 * Whether the Know Your Flag event is on. Turns false the moment it ends, also on a page left open.
 * If an admin turns it off early, open pages follow on their next load.
 */
export function useFlagEvent() {
  const liveAtRender = useContext(LiveAtRender);
  return useSyncExternalStore(atEventEnd, () => liveAtRender && flagEventTimeLeft() > 0, () => liveAtRender);
}

/** Shows its children only while the event is on. */
export function DuringFlagEvent({ children }: { children: React.ReactNode }) {
  return useFlagEvent() ? children : null;
}
