"use client";

import { useLenis } from "lenis/react";
import { useEffect, useRef, useState } from "react";
import { DuringFlagEvent } from "@/components/providers/FlagEvent";
import { WavingFlag } from "@/components/sections/WavingFlag";
import { CloseIcon, SoundOffIcon, SoundOnIcon } from "@/components/ui/icons";
import { FLAG_GAME_PATH } from "@/lib/know-your-flag";
import { useSong } from "./useSong";

/** Temporary: the Victory Day greeting and song, on every page of the site while the event is on. */
export function VictoryDay() {
  return (
    <DuringFlagEvent>
      <GreetingAndSong />
    </DuringFlagEvent>
  );
}

const SEEN_KEY = "victory-day-greeted";
const GREETING_DELAY_MS = 900;

function GreetingAndSong() {
  const { on, playing, setOn } = useSong();

  return (
    <>
      <button
        type="button"
        data-song
        onClick={() => setOn(!playing)}
        aria-label={playing ? "Mute the music" : "Play the music"}
        title={playing ? "Mute the music" : "Play the music"}
        className="fixed bottom-[calc(max(1rem,env(safe-area-inset-bottom))+3.75rem)] left-[max(1rem,env(safe-area-inset-left))] z-40 grid size-12 place-items-center rounded-full border border-flare/55 bg-black/60 text-flare backdrop-blur-xl transition-[background-color,color,border-color] duration-300 ease-ui hover:border-flare hover:bg-lava hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-flare"
      >
        {playing ? <SoundOnIcon className="size-5" /> : <SoundOffIcon className="size-5" />}
      </button>
      <Greeting soundOn={on} setSoundOn={setOn} />
    </>
  );
}

/** Shown once per visit (until the tab is closed), shortly after the visitor arrives. */
function Greeting({ soundOn, setSoundOn }: { soundOn: boolean; setSoundOn: (on: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const lenis = useLenis();

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {}
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      setOpen(true);
    }, GREETING_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Open as a modal, and hold the page still behind it.
  useEffect(() => {
    if (!open) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    lenis?.stop();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      lenis?.start();
      root.style.overflow = previous;
    };
  }, [open, lenis]);

  if (!open) return null;
  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      aria-labelledby="victory-day-title"
      data-lenis-prevent
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(27rem,calc(100vw-2rem))] animate-[hero-fade-up_0.6s_var(--ease-reveal)_both] overflow-y-auto rounded-[24px] border border-glass-border bg-[#120c09] p-0 text-fg backdrop:bg-black/70 backdrop:backdrop-blur-sm motion-reduce:animate-none"
    >
      <div className="flex flex-col items-center px-6 pt-10 pb-7 text-center">
        <div className="w-[min(13rem,60%)]">
          <WavingFlag />
        </div>
        <h2 id="victory-day-title" lang="bn" className="mt-5 text-[clamp(1.7rem,7vw,2.1rem)] leading-tight font-bold">
          বিজয় দিবসের শুভেচ্ছা
        </h2>
        <p className="mt-3 text-[1.05rem] leading-[1.6]">
          Happy Victory Day from JUKTI. Do you know your flag? Play the game and take your place on the leaderboard.
        </p>
        <div className="mt-6 flex w-full flex-col gap-3">
          {/* A plain link: the game is a static page outside the Next.js app. */}
          <a href={FLAG_GAME_PATH} className="btn-pill btn-flag">
            Play the game
          </a>
          <button type="button" onClick={close} className="btn-pill btn-ghost">
            Continue to the site
          </button>
        </div>
        <button
          type="button"
          data-song
          aria-pressed={soundOn}
          onClick={() => setSoundOn(!soundOn)}
          className="mt-4 inline-flex min-h-11 items-center gap-2 px-3 text-[0.95rem] text-body transition-colors hover:text-fg"
        >
          {soundOn ? <SoundOnIcon className="size-5" /> : <SoundOffIcon className="size-5" />}
          Music: {soundOn ? "on" : "off"}
        </button>
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-body transition-colors hover:text-fg"
      >
        <CloseIcon />
      </button>
    </dialog>
  );
}
