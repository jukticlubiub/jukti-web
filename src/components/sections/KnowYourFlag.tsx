import { FLAG_GAME_PATH } from "@/lib/know-your-flag";
import { Reveal } from "@/components/ui/Reveal";
import { WavingFlag } from "./WavingFlag";

/** Temporary Victory Day section linking to the game, shown while the event is on (lib/know-your-flag.ts). */
export function KnowYourFlag() {
  return (
    <section
      id="know-your-flag"
      aria-labelledby="know-your-flag-title"
      className="relative z-10 px-[clamp(1.25rem,8vw,10rem)] pb-[clamp(5rem,10vw,12rem)]"
    >
      <Reveal>
        <div className="glass-card mx-auto grid max-w-[80rem] items-center gap-[clamp(2rem,5vw,5rem)] p-[clamp(1.5rem,4.5vw,4.5rem)] md:grid-cols-2">
          <WavingFlag />
          <div>
            <p className="text-[clamp(1rem,1.2vw,1.25rem)] font-medium text-flare">
              <span lang="bn">শুভ বিজয় দিবস</span> · 16 December
            </p>
            <h2 id="know-your-flag-title" className="mt-4 font-heading text-[clamp(1.8rem,3.2vw,3.5rem)] leading-[1.1]">
              Know Your Flag
            </h2>
            <p className="mt-5 max-w-[34rem] text-[clamp(1.05rem,1.3vw,1.4rem)] leading-[1.6]">
              Most people draw the flag of Bangladesh wrong. Debug it in five levels, beat the clock, then take the
              1971 bonus round.
            </p>
            {/* Plain links: the game is a static page outside the Next.js app. */}
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={FLAG_GAME_PATH} className="btn-pill btn-flag">
                Play the game
              </a>
              <a href={`${FLAG_GAME_PATH}#scoreboard`} className="btn-pill btn-ghost">
                Leaderboard
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
