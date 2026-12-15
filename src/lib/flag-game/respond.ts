import "server-only";
import { FlagGameUnavailable } from "./scores";

const headers = { "Cache-Control": "no-store" };

/** A refusal the game explains to the player: { error }. */
export const refuse = (error: string, status: number) => Response.json({ error }, { status, headers });

/** What `work` returns, as JSON for the game (never cached); 503 if the game's database can't be reached. */
export async function respond(work: () => Promise<Response | object>) {
  try {
    const result = await work();
    return result instanceof Response ? result : Response.json(result, { headers });
  } catch (error) {
    if (error instanceof FlagGameUnavailable) return refuse("unavailable", 503);
    throw error;
  }
}
