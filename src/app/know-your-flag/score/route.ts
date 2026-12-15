import { refuse, respond } from "@/lib/flag-game/respond";
import { finishedRun, finishRun } from "@/lib/flag-game/scores";

/** Saves a finished run: { player }, with their place on the scoreboard. Safe to send again. */
export async function POST(request: Request) {
  return respond(async () => {
    const run = finishedRun.safeParse(await request.json().catch(() => null));
    const player = run.success ? await finishRun(run.data) : null;
    return player ? { player } : refuse("rejected", 422);
  });
}
