import { Suspense } from "react";
import { FlagPlayerNames } from "@/components/admin/FlagPlayerNames";
import { Empty, PageHeader, PageSkeleton } from "@/components/admin/ui";
import { requireArea } from "@/lib/admin/access";
import { FlagGameUnavailable, listPlayers } from "@/lib/flag-game/scores";

// Signed out, the layout shows the sign-in screen instead of this page (see admin/layout.tsx).
export const instant = false;

export const metadata = { title: "Game player names" };

export default function FlagPlayersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FlagPlayers />
    </Suspense>
  );
}

async function FlagPlayers() {
  await requireArea("settings");
  const players = await listPlayers().catch((error) => {
    if (error instanceof FlagGameUnavailable) return null;
    throw error;
  });

  return (
    <>
      <PageHeader title="Game player names" description="Everyone who has played Know Your Flag. Change a name that isn’t decent: the scoreboard shows the new one within a few seconds. Their score and place stay the same." />
      {!players ? (
        <Empty title="Couldn’t load the players">The game’s database didn’t answer. Try again in a moment.</Empty>
      ) : players.length === 0 ? (
        <Empty title="No players yet" />
      ) : (
        <FlagPlayerNames players={players} />
      )}
    </>
  );
}
