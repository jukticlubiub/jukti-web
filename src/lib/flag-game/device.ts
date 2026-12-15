import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { FLAG_GAME_PATH } from "@/lib/know-your-flag";

/** Remembers the device a player used, so each gets one try. Only sent to the game's own pages. */
const COOKIE = "know-your-flag-device";
const YEAR = 60 * 60 * 24 * 365;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** This device's id, or null if it hasn't tried to play yet. */
export async function getDevice() {
  const id = (await cookies()).get(COOKIE)?.value;
  return id && UUID.test(id) ? id : null;
}

/** This device's id, given one if it has none (so only in route handlers). */
export async function ensureDevice() {
  const id = (await getDevice()) ?? crypto.randomUUID();
  (await cookies()).set(COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: FLAG_GAME_PATH, maxAge: YEAR });
  return id;
}

/** One home or phone gets a whole /64 of IPv6 addresses and can change within it, so only that half counts. */
function network(ip: string) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const groups = ip.includes("::") ? [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill("0"), ...end] : start;
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "").toLowerCase()).join(":");
}

/**
 * Where the request comes from, for the limits: its IP address and browser, scrambled with `secret`
 * so the addresses themselves are never stored. Vercel sets x-forwarded-for itself; visitors can't fake it.
 */
export async function getOrigin(secret: string) {
  const list = await headers();
  const ip = list.get("x-forwarded-for")?.split(",")[0].trim() || list.get("x-real-ip") || "unknown";
  const scramble = (value: string) => createHash("sha256").update(`${secret}:${value}`).digest("hex").slice(0, 32);
  return { ipHash: scramble(network(ip)), browserHash: scramble(list.get("user-agent") ?? "") };
}
