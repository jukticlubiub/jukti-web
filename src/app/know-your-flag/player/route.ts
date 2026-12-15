import { connection } from "next/server";
import { respond } from "@/lib/flag-game/respond";
import { getPlayer } from "@/lib/flag-game/scores";

/** What this device may do: { player } (see FlagPlayer). */
export async function GET() {
  await connection();
  return respond(async () => ({ player: await getPlayer() }));
}
