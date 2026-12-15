import { ContactButton } from "@/components/layout/ContactButton";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { FlagEventProvider } from "@/components/providers/FlagEvent";
import { SiteProviders } from "@/components/providers/SiteProviders";
import { VictoryDay } from "@/components/victory-day/VictoryDay";
import { flagEventLive } from "@/lib/flag-game/event";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <FlagEventProvider live={await flagEventLive()}>
      <SiteProviders>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <ContactButton />
        <VictoryDay />
      </SiteProviders>
    </FlagEventProvider>
  );
}
