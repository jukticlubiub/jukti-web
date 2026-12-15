import { refuse, respond } from "@/lib/flag-game/respond";
import { startRun, username } from "@/lib/flag-game/scores";

/** Starts this device's one try under the username sent as { name }: { run, name }. */
export async function POST(request: Request) {
  return respond(async () => {
    const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
    const name = username.safeParse(body?.name);
    if (!name.success) return refuse("invalid_name", 422);
    const result = await startRun(name.data);
    if (result.status !== "ok") return refuse(result.status, result.status === "rate_limited" ? 429 : 409);
    return { run: result.run, name: name.data };
  });
}
