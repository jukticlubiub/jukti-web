import { connection } from "next/server";
import { respond } from "@/lib/flag-game/respond";
import { getScoreboard } from "@/lib/flag-game/scores";

/**
 * The live scoreboard, which every open game asks for every few seconds. It's the same for everyone,
 * so Vercel keeps each answer for 3 seconds: a full room costs the database one query, not hundreds.
 */
export async function GET() {
  await connection();
  const response = await respond(getScoreboard);
  if (response.ok) {
    response.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    response.headers.set("Vercel-CDN-Cache-Control", "max-age=3, stale-while-revalidate=5");
  }
  return response;
}
