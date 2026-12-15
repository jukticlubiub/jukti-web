import { FLAG_EVENT_SETTING } from "@/lib/know-your-flag";
import { supabaseEnv } from "@/lib/supabase/config";

/**
 * The event's on/off switch (Admin > Settings), a row in site_settings: {"on": true|false}. With no
 * row the event is on, until its end. Null if it can't be read. A plain request, so the proxy can use it too.
 */
export async function readFlagSwitch(): Promise<boolean | null> {
  if (!supabaseEnv) return true;
  try {
    const response = await fetch(`${supabaseEnv.url}/rest/v1/site_settings?select=value&key=eq.${FLAG_EVENT_SETTING}`, {
      headers: { apikey: supabaseEnv.key },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as { value: { on?: boolean } | null }[];
    return rows[0]?.value?.on !== false;
  } catch {
    return null;
  }
}
