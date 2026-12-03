"use server";

import { revalidatePath } from "next/cache";
import { arenaDemoEnabled } from "@/lib/arena/demo";
import type { ArenaBoard, ArenaMatch } from "@/lib/arena/engine";
import {
  allegianceFor,
  loadArenaBoard,
  openDemoCorner,
  resolveDueArenas,
  ingestCornersForMatch,
} from "@/lib/arena/engine";
import {
  DELIVERIES,
  KEEPERS,
  MARKINGS,
  TARGETS,
  type Delivery,
  type KeeperPos,
  type Marking,
  type PitchSide,
  type TargetZone,
} from "@/lib/arena/types";
import type { CompetitionId } from "@/lib/brand";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

async function refresh(matchId: string) {
  if (!hasAdminClient()) return;
  const admin = createAdminClient();
  await resolveDueArenas(admin);
  const { data } = await admin
    .from("matches")
    .select(
      "id, competition_id, external_id, home_team, away_team, kickoff_at, status",
    )
    .eq("id", matchId)
    .maybeSingle();
  if (data?.status === "live") {
    const match: ArenaMatch = {
      id: data.id,
      competitionId: data.competition_id as CompetitionId,
      externalId: data.external_id,
      homeTeam: data.home_team,
      awayTeam: data.away_team,
      kickoffAt: data.kickoff_at,
      status: data.status,
    };
    await ingestCornersForMatch(admin, match);
  }
}

export async function tickArena(matchId: string): Promise<ArenaBoard | null> {
  try {
    await refresh(matchId);
  } catch (err) {
    console.error("Arena tick:", err);
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: match } = await supabase
    .from("matches")
    .select("id, home_team, away_team")
    .eq("id", matchId)
    .maybeSingle();
  if (!match) return null;
  const board = await loadArenaBoard(
    supabase,
    { id: match.id, homeTeam: match.home_team, awayTeam: match.away_team },
    user?.id ?? null,
  );
  return board;
}

export async function submitArenaPick(
  roundId: string,
  pick:
    | { role: "attack"; delivery: Delivery; target: TargetZone }
    | { role: "defense"; marking: Marking; keeper: KeeperPos },
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to take the corner." };

  if (pick.role === "attack") {
    if (!DELIVERIES.includes(pick.delivery) || !TARGETS.includes(pick.target)) {
      return { ok: false, error: "Pick a delivery and a target." };
    }
  } else if (!MARKINGS.includes(pick.marking) || !KEEPERS.includes(pick.keeper)) {
    return { ok: false, error: "Pick a shape and where the keeper starts." };
  }

  const { data: round } = await supabase
    .from("arena_rounds")
    .select("id, match_id, status, locks_at, attacking_side")
    .eq("id", roundId)
    .maybeSingle();
  if (!round || round.status !== "open" || new Date(round.locks_at).getTime() <= Date.now()) {
    return { ok: false, error: "That corner is already locked." };
  }

  const { data: match } = await supabase
    .from("matches")
    .select("home_team, away_team")
    .eq("id", round.match_id)
    .maybeSingle();
  const { data: profile } = await supabase
    .from("profiles")
    .select("supported_team")
    .eq("id", user.id)
    .maybeSingle();

  if (match) {
    const allegiance = allegianceFor(
      profile?.supported_team ?? null,
      { homeTeam: match.home_team, awayTeam: match.away_team },
      round.attacking_side as PitchSide,
    );
    if (allegiance !== "neutral" && allegiance !== pick.role) {
      return { ok: false, error: "Your club is on the other side of this corner." };
    }
  }

  const row: {
    round_id: string;
    user_id: string;
    role: "attack" | "defense";
    delivery: Delivery | null;
    target_zone: TargetZone | null;
    marking: Marking | null;
    keeper: KeeperPos | null;
  } =
    pick.role === "attack"
      ? {
          round_id: roundId,
          user_id: user.id,
          role: "attack",
          delivery: pick.delivery,
          target_zone: pick.target,
          marking: null,
          keeper: null,
        }
      : {
          round_id: roundId,
          user_id: user.id,
          role: "defense",
          delivery: null,
          target_zone: null,
          marking: pick.marking,
          keeper: pick.keeper,
        };

  const { error } = await supabase
    .from("arena_picks")
    .upsert(row, { onConflict: "round_id,user_id" });
  if (error) {
    return {
      ok: false,
      error: /arena_picks|schema cache/i.test(error.message)
        ? "Run migration 019_dead_ball_arena.sql, then try again."
        : error.message,
    };
  }

  revalidatePath(`/matches/${round.match_id}`);
  return { ok: true };
}

export async function triggerDemoCorner(
  matchId: string,
  side: PitchSide,
): Promise<{ ok: boolean; error?: string }> {
  if (!arenaDemoEnabled()) {
    return { ok: false, error: "Demo corners are off on this deployment." };
  }
  if (!hasAdminClient()) {
    return { ok: false, error: "Set SUPABASE_SERVICE_ROLE_KEY to open a demo corner." };
  }
  if (side !== "home" && side !== "away") {
    return { ok: false, error: "Pick home or away." };
  }
  const admin = createAdminClient();
  const result = await openDemoCorner(admin, matchId, side);
  if (!result.ok) return result;
  revalidatePath(`/matches/${matchId}`);
  return { ok: true };
}
