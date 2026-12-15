"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FLAG_GAME_PATH, VICTORY_SONG } from "@/lib/know-your-flag";

const VOLUME = 0.35;
/** Shared with the game's Sound button, so muting one mutes the other. */
const SOUND_KEY = "flag-sound";
/** Where the song had got to, so it carries on after a full page load. */
const TIME_KEY = "victory-song-time";
const CHANGED = "victory-song-sound";

/** Storage can be blocked (private windows, strict settings); the song then just forgets. */
function read(store: "localStorage" | "sessionStorage", key: string) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}
function write(store: "localStorage" | "sessionStorage", key: string, value: string) {
  try {
    window[store].setItem(key, value);
  } catch {}
}

let soundOn: boolean | null = null;
const isSoundOn = () => (soundOn ??= read("localStorage", SOUND_KEY) !== "off");
function onSoundChange(callback: () => void) {
  window.addEventListener(CHANGED, callback);
  return () => window.removeEventListener(CHANGED, callback);
}

/**
 * The Victory Day song, looping quietly. Browsers refuse sound until the visitor has tapped, clicked
 * or pressed a key on the page, so if it can't start at once it starts with the first of those.
 * `on`: what the visitor wants. `playing`: whether it can be heard.
 */
export function useSong() {
  const on = useSyncExternalStore(onSoundChange, isSoundOn, () => true);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const song = new Audio();
    song.preload = "none"; // nothing is downloaded for visitors who muted it
    song.src = VICTORY_SONG;
    song.loop = true;
    song.volume = VOLUME;
    const from = Number(read("sessionStorage", TIME_KEY));
    if (from > 0) song.currentTime = from;
    audio.current = song;

    const start = () => {
      if (isSoundOn() && !document.hidden && song.paused) song.play().catch(() => {});
    };
    const onGesture = (e: Event) => {
      // The song's own buttons decide for themselves, and a click through to the game leaves this page.
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest(`[data-song], a[href^="${FLAG_GAME_PATH}"]`)) return;
      start();
    };
    const onVisibility = () => (document.hidden ? song.pause() : start());
    const keepTime = () => write("sessionStorage", TIME_KEY, String(song.currentTime));
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    song.addEventListener("play", onPlay);
    song.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", keepTime);
    const gestures = ["click", "touchend", "keydown"];
    gestures.forEach((g) => document.addEventListener(g, onGesture, true));
    start();

    // Fetch it once the page itself has loaded, so it's ready by the first tap.
    let idle = 0;
    const fetchAhead = () => {
      idle = window.setTimeout(() => {
        const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
        if (isSoundOn() && !connection?.saveData) song.preload = "auto";
      }, 300);
    };
    if (document.readyState === "complete") fetchAhead();
    else window.addEventListener("load", fetchAhead, { once: true });

    return () => {
      window.clearTimeout(idle);
      window.removeEventListener("load", fetchAhead);
      keepTime();
      song.pause();
      song.removeEventListener("play", onPlay);
      song.removeEventListener("pause", onPause);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", keepTime);
      gestures.forEach((g) => document.removeEventListener(g, onGesture, true));
      audio.current = null;
    };
  }, []);

  const setOn = useCallback((next: boolean) => {
    soundOn = next;
    write("localStorage", SOUND_KEY, next ? "on" : "off");
    window.dispatchEvent(new Event(CHANGED));
    if (next) audio.current?.play().catch(() => {});
    else audio.current?.pause();
  }, []);

  return { on, playing, setOn };
}
