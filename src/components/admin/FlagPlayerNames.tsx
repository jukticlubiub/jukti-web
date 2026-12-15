"use client";

import { useState } from "react";
import { renameFlagPlayer } from "@/lib/admin/actions/flag-players";
import { cn } from "@/lib/cn";
import type { ListedPlayer } from "@/lib/flag-game/scores";
import { AdminForm, inputClass, TextField } from "./forms";
import { Cell, Empty, formatWhen, Pill, Row, Table } from "./ui";

/** Admin > Game player names: every player of Know Your Flag, with a form to change their name. */
export function FlagPlayerNames({ players }: { players: ListedPlayer[] }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const wanted = query.normalize("NFKC").trim().toLowerCase();
  const shown = players.filter((p) => p.name.toLowerCase().includes(wanted));

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search names" aria-label="Search names" className={cn(inputClass, "h-11 max-w-xs")} />
        <p className="text-[0.88rem] text-muted">
          {wanted ? `${shown.length} of ${players.length}` : players.length} {players.length === 1 ? "player" : "players"}
        </p>
      </div>
      {shown.length === 0 ? (
        <Empty title="No one matches" />
      ) : (
        <Table head={["Name", "Points", "Started", ""]}>
          {shown.map((p) => (
            <Row key={p.id}>
              <Cell className="break-words text-fg">
                {p.name}
                {p.hidden && <Pill className="ml-2">Off the scoreboard</Pill>}
              </Cell>
              <Cell label="Points" className="tabular-nums">
                {p.total ?? <span className="text-muted">Not finished</span>}
              </Cell>
              <Cell label="Started" className="text-muted">
                {formatWhen(p.startedAt)}
              </Cell>
              <Cell className="md:w-[22rem] md:text-right">
                <button
                  type="button"
                  aria-expanded={editing === p.id}
                  aria-label={`Change the name ${p.name}`}
                  onClick={() => setEditing(editing === p.id ? null : p.id)}
                  className="inline-flex h-8 items-center rounded-full border border-glass-border px-3 text-[0.8rem] whitespace-nowrap text-body transition-colors hover:border-flare/50 hover:text-fg"
                >
                  {editing === p.id ? "Close" : "Change name"}
                </button>
                {editing === p.id && (
                  <AdminForm action={renameFlagPlayer} submitLabel="Save name" className="mt-3 text-left">
                    {(state) => (
                      <>
                        <input type="hidden" name="id" value={p.id} />
                        <TextField label="New name" name="name" state={state} defaultValue={p.name} maxLength={24} autoComplete="off" autoFocus />
                      </>
                    )}
                  </AdminForm>
                )}
              </Cell>
            </Row>
          ))}
        </Table>
      )}
    </div>
  );
}
