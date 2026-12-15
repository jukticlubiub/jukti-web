/**
 * Know Your Flag, the Victory Day 2026 event. TEMPORARY: everything it changes on the site
 * switches back by itself at this moment, with no deploy needed:
 * - the homepage's Contact us button, which leads to the game meanwhile
 * - the homepage section about the game
 * - Juro's flag and what he says
 * - the greeting, the background song and its mute button (components/victory-day)
 * - the game itself (/know-your-flag then leads to the homepage)
 *
 * To end it early, use Admin > Settings (see flag-game/switch.ts). To run it longer, change the time and deploy.
 */
export const FLAG_EVENT_ENDS = "2026-12-17T00:00:00+06:00"; // the end of 16 December, Dhaka time

/** The site_settings row that can turn the event off before then. */
export const FLAG_EVENT_SETTING = "event.know_your_flag";

export const FLAG_GAME_PATH = "/know-your-flag";

/** Dhono Dhanno Pushpo Bhora (instrumental): the site's background song, also on the game's leaderboard.
 * Browsers keep it for a month (next.config.ts): give a changed file a new name. */
export const VICTORY_SONG = `${FLAG_GAME_PATH}/assets/victory-song-v2.m4a`;

const endsAt = Date.parse(FLAG_EVENT_ENDS);

/** Milliseconds until the event ends; 0 once it's over. */
export const flagEventTimeLeft = () => Math.max(0, endsAt - Date.now());
