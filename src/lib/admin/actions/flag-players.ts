"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { FlagGameUnavailable, renamePlayer, username } from "@/lib/flag-game/scores";
import { type ActionState, failed, ok, str } from "../form";
import { guard } from "../guard";

/** Change the name a Know Your Flag player shows on the scoreboard (Admin > Game player names). */
export async function renameFlagPlayer(previous: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard("settings");
  if (!g.ok) return g.state;
  const id = z.uuid().safeParse(str(fd, "id"));
  if (!id.success) return failed("Unknown player. Reload the page and try again.");
  const name = username.safeParse(str(fd, "name"));
  if (!name.success) return failed("Check the name.", { name: "2–24 letters or numbers. Spaces, dots, dashes and underscores are fine too." });
  try {
    const result = await renamePlayer(id.data, name.data);
    if (result === "taken") return failed("Another player has that name.", { name: "Pick a different one." });
    if (result === "missing") return failed("That player is no longer there. Reload the page.");
  } catch (error) {
    if (error instanceof FlagGameUnavailable) return failed("The game’s database didn’t answer. Nothing was changed. Try again in a moment.");
    throw error;
  }
  refresh();
  return ok(previous, "Name changed.");
}
