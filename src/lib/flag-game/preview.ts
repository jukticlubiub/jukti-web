import "server-only";
import type { FinishedRun, FlagPlayer, FlagScoreboard, ListedPlayer, StartResult } from "./scores";

/**
 * Development without the game's database: the same rules, roughly, in memory (gone on restart).
 * The real ones are in supabase/know-your-flag/setup.sql.
 */
type Row = { run: string; device: string; name: string; starts: number; startedAt: number; total: number | null; seconds: number };
const sample = (name: string, total: number, seconds: number): Row => ({ run: name, device: name, name, starts: 1, startedAt: 0, total, seconds });
const store = globalThis as typeof globalThis & { flagPreviewRows?: Row[]; flagPreviewAttempts?: number[] };
const rows = (store.flagPreviewRows ??= [
  sample("Sample Player One", 702, 148),
  sample("নমুনা খেলোয়াড়", 655, 171),
  sample("A_very_long_username_24c", 610, 190),
  ...[540, 488, 431, 377, 302, 215].map((points, i) => sample(`Sample ${i + 4}`, points, 200 + i * 17)),
]);
const attempts = (store.flagPreviewAttempts ??= []);
const ATTEMPTS_PER_MINUTE = 5;

export function previewScoreboard(): FlagScoreboard {
  const ranked = rows.filter((r) => r.total !== null).sort((a, b) => b.total! - a.total! || a.seconds - b.seconds);
  return { players: ranked.length, top: ranked.slice(0, 50).map((r, i) => ({ rank: i + 1, key: r.run, name: r.name, total: r.total!, seconds: r.seconds })) };
}

export const previewPlayers = (): ListedPlayer[] =>
  rows.map((r) => ({ id: r.run, name: r.name, total: r.total, startedAt: new Date(r.startedAt).toISOString(), hidden: false })).sort((a, b) => (b.total ?? -1) - (a.total ?? -1));

export function previewPlayer(device: string | null): FlagPlayer {
  const row = rows.find((r) => r.device === device);
  if (!row) return { status: "new" };
  const status = row.total !== null ? "finished" : row.starts >= 2 ? "locked" : "unfinished";
  return { status, name: row.name, key: row.run, total: row.total, rank: previewScoreboard().top.find((t) => t.key === row.run)?.rank ?? null };
}

export function startPreview(device: string, name: string): StartResult {
  const now = Date.now();
  if (attempts.filter((t) => t > now - 60_000).length >= ATTEMPTS_PER_MINUTE) return { status: "rate_limited" };
  attempts.push(now);
  const row = rows.find((r) => r.device === device);
  if (row) {
    if (row.total !== null || row.starts >= 2) return { status: "already_played" };
    row.starts += 1;
    row.startedAt = now;
    return { status: "ok", run: row.run };
  }
  if (rows.some((r) => r.name.toLowerCase() === name.toLowerCase())) return { status: "name_taken" };
  const run = crypto.randomUUID();
  rows.push({ run, device, name, starts: 1, startedAt: now, total: null, seconds: 0 });
  return { status: "ok", run };
}

export function finishPreview(device: string, run: FinishedRun): FlagPlayer | null {
  const row = rows.find((r) => r.device === device && r.run === run.run);
  if (!row) return null;
  if (row.total === null) {
    row.total = Math.max(0, run.levels.reduce((a, b) => a + b, 0) + run.quiz - run.penalty);
    row.seconds = Math.round((Date.now() - row.startedAt) / 1000);
  }
  return previewPlayer(device);
}
