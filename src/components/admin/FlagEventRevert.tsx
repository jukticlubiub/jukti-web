"use client";

import { setFlagEvent } from "@/lib/admin/actions/content";
import { ActionButton } from "./forms";
import { Pill } from "./ui";

/** Admin > Settings: takes the Victory Day event off the site, or puts it back, without a deploy. */
export function FlagEventRevert({ state, ends }: { state: "on" | "off" | "over"; ends: string }) {
  if (state === "over") {
    return (
      <p className="text-[0.95rem] leading-relaxed text-body/85">
        <Pill tone="grey">Over</Pill> <span className="ml-2">The event ended on {ends}, and the site went back to normal by itself.</span>
      </p>
    );
  }
  const on = state === "on";
  return (
    <div className="grid gap-4">
      <p className="text-[0.95rem] leading-relaxed text-body/85">
        <Pill tone={on ? "orange" : "green"}>{on ? "Event is on" : "Back to normal"}</Pill>{" "}
        <span className="ml-2">
          {on ? `It switches off by itself on ${ends}. You can also end it now.` : `The event is off. Until ${ends} you can still turn it back on.`}
        </span>
      </p>
      {on ? (
        <ActionButton key="off" action={setFlagEvent} fields={{ on: "false" }} label="Revert the site to normal" confirm="Take the event off the site now?" tone="danger" className="h-10 px-5 text-[0.88rem]" />
      ) : (
        <ActionButton key="on" action={setFlagEvent} fields={{ on: "true" }} label="Turn the event back on" confirm="Show the event on the site again?" tone="primary" className="h-10 px-5 text-[0.88rem]" />
      )}
    </div>
  );
}
