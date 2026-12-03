import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ArenaMatch } from "./engine";
import {
  ingestCornersForMatch,
  loadArenaBoard,
  resolveDueArenas,
} from "./engine";

/** Resolve anything due, look for a fresh corner, then read the public board. */
export async function prepareArenaBoard(
  match: ArenaMatch,
  userId: string | null,
) {
  if (hasAdminClient()) {
    try {
      const admin = createAdminClient();
      await resolveDueArenas(admin);
      if (match.status === "live") {
        await ingestCornersForMatch(admin, match);
      }
    } catch (err) {
      console.error("Arena prepare skipped:", err);
    }
  }

  const supabase = await createClient();
  return loadArenaBoard(
    supabase,
    { id: match.id, homeTeam: match.homeTeam, awayTeam: match.awayTeam },
    userId,
  );
}
