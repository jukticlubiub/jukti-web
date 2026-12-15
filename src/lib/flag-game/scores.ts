import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { ensureDevice, getDevice, getOrigin } from "./device";
import { finishPreview, previewPlayer, previewPlayers, previewScoreboard, startPreview } from "./preview";

/**
 * Players and the scoreboard of Know Your Flag (see lib/know-your-flag.ts). Players only pick a
 * username, and get one try per device. They live in their own Supabase project, apart from the
 * site's users; its rules and limits are in supabase/know-your-flag/setup.sql. Without that project,
 * in development, an in-memory stand-in is used.
 */
const url = process.env.KNOW_YOUR_FLAG_DB_URL;
const key = process.env.KNOW_YOUR_FLAG_DB_SECRET;
const env = url && key ? { url, key } : null;

/**
 * What this device may do: "new" hasn't played; "unfinished" closed the page mid-game and may begin
 * again, once; "locked" already did; "finished" has a score. `key` marks their row on the scoreboard.
 */
export type FlagPlayer = { status: "new" } | { status: "unfinished" | "locked" | "finished"; name: string; key: string; total: number | null; rank: number | null };
export type FlagScoreboard = { players: number; top: { rank: number; key: string; name: string; total: number; seconds: number }[] };
export type StartResult = { status: "ok"; run: string } | { status: "rate_limited" | "already_played" | "name_taken" | "ip_full" };

/** Letters (any alphabet), numbers, spaces and . _ - ; the database checks the length again and that it's free. */
export const username = z
  .string()
  .transform((name) => name.normalize("NFKC").trim().replace(/\s+/g, " "))
  .pipe(z.string().min(2).max(24).regex(/^[\p{L}\p{M}\p{N} ._-]+$/u).regex(/[\p{L}\p{N}]/u));

const count = z.number().int().min(0);
export const finishedRun = z.object({
  run: z.uuid(),
  levels: z.array(count.max(130)).length(5),
  quiz: count.max(125),
  away: count.max(10_000),
  awaySeconds: count.max(1_000_000),
  penalty: count.max(250_000),
});
export type FinishedRun = z.infer<typeof finishedRun>;

export class FlagGameUnavailable extends Error {}

function db() {
  if (!env) throw new FlagGameUnavailable("not set up");
  return createClient(env.url, env.key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function unavailable(error: { message: string }) {
  console.error("Know Your Flag:", error.message);
  return new FlagGameUnavailable(error.message);
}

async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw unavailable(error);
  return data as T;
}

const preview = !env && process.env.NODE_ENV !== "production";

export async function getPlayer(): Promise<FlagPlayer> {
  const device = await getDevice();
  if (preview) return previewPlayer(device);
  // Asked even for a new device, so the game says at once if the database can't be reached.
  return call("flag_player", { p_device: device ?? crypto.randomUUID() });
}

/** Starts the clock for this device, remembering it. */
export async function startRun(name: string): Promise<StartResult> {
  const device = await ensureDevice();
  if (preview) return startPreview(device, name);
  const origin = await getOrigin(env?.key ?? "");
  return call("flag_start", { p_device: device, p_name: name, p_ip_hash: origin.ipHash, p_browser_hash: origin.browserHash });
}

/** Saves a finished run; null if it can't be accepted. */
export async function finishRun(run: FinishedRun): Promise<FlagPlayer | null> {
  const device = await getDevice();
  if (!device) return null;
  if (preview) return finishPreview(device, run);
  return call("flag_finish", {
    p_device: device,
    p_run: run.run,
    p_levels: run.levels,
    p_quiz: run.quiz,
    p_away: run.away,
    p_away_seconds: run.awaySeconds,
    p_penalty: run.penalty,
  });
}

export async function getScoreboard(): Promise<FlagScoreboard> {
  return preview ? previewScoreboard() : call("flag_scoreboard");
}

/* ---------- For the admin panel ---------- */

export type ListedPlayer = { id: string; name: string; total: number | null; startedAt: string; hidden: boolean };

/** Supabase returns at most this many rows at once. */
const PAGE = 1000;

/** Everyone who has played, best score first, then those who haven't finished. */
export async function listPlayers(): Promise<ListedPlayer[]> {
  if (preview) return previewPlayers();
  const players: ListedPlayer[] = [];
  for (;;) {
    const { data, error } = await db()
      .from("flag_players")
      .select("id, name, total, startedAt:started_at, hidden")
      .order("total", { ascending: false, nullsFirst: false })
      .order("started_at")
      .order("id")
      .range(players.length, players.length + PAGE - 1);
    if (error) throw unavailable(error);
    players.push(...(data as ListedPlayer[]));
    if (data.length < PAGE) return players;
  }
}

/** Gives a player another name. Names are unique, whatever their capitals. */
export async function renamePlayer(id: string, name: string): Promise<"ok" | "taken" | "missing"> {
  const { data, error } = await db().from("flag_players").update({ name }).eq("id", id).select("id");
  if (error?.code === "23505") return "taken";
  if (error) throw unavailable(error);
  return data.length > 0 ? "ok" : "missing";
}
