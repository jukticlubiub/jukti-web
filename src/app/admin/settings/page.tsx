import { Suspense } from "react";
import { SocialsForm } from "@/components/admin/ContentForms";
import { FlagEventRevert } from "@/components/admin/FlagEventRevert";
import { PageHeader, PageSkeleton, Panel } from "@/components/admin/ui";
import { requireArea } from "@/lib/admin/access";
import { getSocials } from "@/lib/content/queries";
import { flagEventLive } from "@/lib/flag-game/event";
import { FLAG_EVENT_ENDS, flagEventTimeLeft } from "@/lib/know-your-flag";

// Signed out, the layout shows the sign-in screen instead of this page (see admin/layout.tsx).
export const instant = false;

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  await requireArea("settings");
  const [socials, flagEvent] = await Promise.all([getSocials(), flagEventLive()]);
  const ends = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Dhaka" }).format(Date.parse(FLAG_EVENT_ENDS) - 1);
  return (
    <>
      <PageHeader title="Settings" description="Site-wide details. Where emails are delivered is set by the server’s environment variables (see .env.example)." />
      <Panel
        title="Site revert: Victory Day event"
        description="Takes off the game, the greeting, the song, Juro’s flag and the homepage section, and brings the Contact us button back. Players’ scores are kept."
        className="mb-6"
      >
        <FlagEventRevert state={flagEvent ? "on" : flagEventTimeLeft() > 0 ? "off" : "over"} ends={`the night of ${ends}`} />
      </Panel>
      <Panel title="Social links" description="Shown in the footer and on the Contact page.">
        <SocialsForm socials={socials} />
      </Panel>
    </>
  );
}
