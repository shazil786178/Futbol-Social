import type { SupabaseClient } from "@supabase/supabase-js";
import type { CompetitionId } from "@/lib/brand";
import { fetchEspnCommentary } from "@/lib/football-api/match-detail";
import {
  fetchEspnRows,
  findSameFixture,
  similarity,
} from "@/lib/football-api/live-scores";
import { commentaryLine, templateCommentary } from "./commentary";
import {
  attackingSide,
  extractCorners,
  isFreshCorner,
  type CommentaryItem,
} from "./corners";
import { hashSeed, resolveCorner, rngFromSeed } from "./resolve";
import { headlineResult, pairFans, pointsFor, tallyFanScore } from "./score";
import {
  DEFAULT_ATTACK,
  DEFAULT_DEFENSE,
  ROUND_MS,
  type ArenaResult,
  type AttackChoice,
  type CornerSide,
  type DefenseChoice,
  type Delivery,
  type KeeperPos,
  type Marking,
  type PitchSide,
  type TargetZone,
} from "./types";

export type ArenaMatch = {
  id: string;
  competitionId: CompetitionId;
  externalId: string | null;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: string;
  status: string;
};

type RoundRow = {
  id: string;
  match_id: string;
  minute: number | null;
  attacking_side: PitchSide;
  corner_side: CornerSide;
  status: "open" | "locked" | "resolved";
  source: "espn" | "demo";
  opens_at: string;
  locks_at: string;
  resolved_at: string | null;
  headline_result: ArenaResult | null;
  commentary: string | null;
  attack_count: number;
  defense_count: number;
  goal_count: number;
  saved_count: number;
  cleared_count: number;
  wide_count: number;
};

type PickRow = {
  id: string;
  user_id: string;
  role: "attack" | "defense";
  delivery: Delivery | null;
  target_zone: TargetZone | null;
  marking: Marking | null;
  keeper: KeeperPos | null;
  created_at: string;
};

export type ArenaPickView = {
  role: "attack" | "defense";
  delivery: Delivery | null;
  target: TargetZone | null;
  marking: Marking | null;
  keeper: KeeperPos | null;
};

export type ArenaRoundView = {
  id: string;
  minute: number | null;
  attackingSide: PitchSide;
  cornerSide: CornerSide;
  status: RoundRow["status"];
  source: "espn" | "demo";
  opensAt: string;
  locksAt: string;
  resolvedAt: string | null;
  headlineResult: ArenaResult | null;
  commentary: string | null;
  attackCount: number;
  defenseCount: number;
  counts: Record<ArenaResult, number>;
};

export type ArenaOutcomeView = {
  result: ArenaResult;
  commentary: string | null;
  attack: AttackChoice;
  defense: DefenseChoice;
};

export type ArenaBoard = {
  ready: boolean;
  fanScore: { home: number; away: number };
  openRound: ArenaRoundView | null;
  latestRound: ArenaRoundView | null;
  myPick: ArenaPickView | null;
  myOutcome: ArenaOutcomeView | null;
  allegiance: "attack" | "defense" | "neutral";
  supportedTeam: string | null;
};

const FETCH_GAP_MS = 12_000;
const lastFetch = new Map<string, number>();

function missingTable(message: string) {
  return /arena_|schema cache|does not exist/i.test(message);
}

function mapRound(row: RoundRow): ArenaRoundView {
  return {
    id: row.id,
    minute: row.minute,
    attackingSide: row.attacking_side,
    cornerSide: row.corner_side,
    status: row.status,
    source: row.source,
    opensAt: row.opens_at,
    locksAt: row.locks_at,
    resolvedAt: row.resolved_at,
    headlineResult: row.headline_result,
    commentary: row.commentary,
    attackCount: row.attack_count,
    defenseCount: row.defense_count,
    counts: {
      goal: row.goal_count,
      saved: row.saved_count,
      cleared: row.cleared_count,
      wide: row.wide_count,
    },
  };
}

export function allegianceFor(
  supportedTeam: string | null,
  match: { homeTeam: string; awayTeam: string },
  attacking: PitchSide,
): "attack" | "defense" | "neutral" {
  if (!supportedTeam) return "neutral";
  const home = similarity(supportedTeam, match.homeTeam) >= 0.8;
  const away = similarity(supportedTeam, match.awayTeam) >= 0.8;
  if (home === away) return "neutral";
  const mine: PitchSide = home ? "home" : "away";
  return mine === attacking ? "attack" : "defense";
}

async function resolveEspnEventId(match: ArenaMatch): Promise<string | null> {
  if (match.externalId?.startsWith("espn-")) {
    return match.externalId.slice("espn-".length);
  }
  const kickoff = new Date(match.kickoffAt).getTime();
  if (Number.isNaN(kickoff)) return null;
  const rows = await fetchEspnRows(
    match.competitionId,
    new Date(kickoff - 86_400_000),
    new Date(kickoff + 86_400_000),
  );
  const twin = findSameFixture(
    {
      home_team: match.homeTeam,
      away_team: match.awayTeam,
      kickoff_at: match.kickoffAt,
    },
    rows,
  );
  if (!twin?.external_id?.startsWith("espn-")) return null;
  return twin.external_id.slice("espn-".length);
}

export async function ingestCornersForMatch(
  supabase: SupabaseClient,
  match: ArenaMatch,
  now = Date.now(),
): Promise<number> {
  if (match.status !== "live") return 0;
  const previous = lastFetch.get(match.id) ?? 0;
  if (now - previous < FETCH_GAP_MS) return 0;
  lastFetch.set(match.id, now);

  let espnId: string | null = null;
  try {
    espnId = await resolveEspnEventId(match);
  } catch (err) {
    console.error("Arena ESPN lookup failed:", err);
    return 0;
  }
  if (!espnId) return 0;

  let commentary: CommentaryItem[] = [];
  try {
    commentary = (await fetchEspnCommentary(
      match.competitionId,
      espnId,
    )) as CommentaryItem[];
  } catch (err) {
    console.error("Arena commentary fetch failed:", err);
    return 0;
  }

  const corners = extractCorners(commentary).filter((corner) =>
    isFreshCorner(corner.wallclock, now),
  );
  let opened = 0;

  for (const corner of corners) {
    const side = attackingSide(corner.teamName, match.homeTeam, match.awayTeam);
    if (!side) continue;

    const { data: open, error: openError } = await supabase
      .from("arena_rounds")
      .select("id")
      .eq("match_id", match.id)
      .eq("status", "open")
      .maybeSingle();
    if (openError) {
      if (!missingTable(openError.message)) {
        console.error("Arena open check:", openError.message);
      }
      return opened;
    }
    if (open) break;

    const { error } = await supabase.from("arena_rounds").insert({
      match_id: match.id,
      external_event_id: corner.externalId,
      minute: corner.minute,
      attacking_side: side,
      corner_side: corner.cornerSide,
      status: "open",
      source: "espn",
      locks_at: new Date(now + ROUND_MS).toISOString(),
    });
    if (!error) {
      opened += 1;
      break;
    }
    if (error.code === "23505") continue;
    if (missingTable(error.message)) return opened;
    console.error("Arena open failed:", error.message);
  }

  return opened;
}

export async function ingestLiveCorners(
  supabase: SupabaseClient,
): Promise<number> {
  const { data, error } = await supabase
    .from("matches")
    .select(
      "id, competition_id, external_id, home_team, away_team, kickoff_at, status",
    )
    .eq("status", "live")
    .limit(12);

  if (error || !data?.length) return 0;

  let opened = 0;
  for (const row of data) {
    opened += await ingestCornersForMatch(supabase, {
      id: row.id,
      competitionId: row.competition_id as CompetitionId,
      externalId: row.external_id,
      homeTeam: row.home_team,
      awayTeam: row.away_team,
      kickoffAt: row.kickoff_at,
      status: row.status,
    });
  }
  return opened;
}

type AttackPick = PickRow & { choice: AttackChoice };
type DefensePick = PickRow & { choice: DefenseChoice };

function asAttack(row: PickRow): AttackPick | null {
  if (row.role !== "attack" || !row.delivery || !row.target_zone) return null;
  return {
    ...row,
    choice: { delivery: row.delivery, target: row.target_zone },
  };
}

function asDefense(row: PickRow): DefensePick | null {
  if (row.role !== "defense" || !row.marking || !row.keeper) return null;
  return { ...row, choice: { marking: row.marking, keeper: row.keeper } };
}

async function finishRound(
  supabase: SupabaseClient,
  round: RoundRow & { match_id: string },
  clubs: { home: string; away: string },
) {
  const { count } = await supabase
    .from("arena_outcomes")
    .select("id", { count: "exact", head: true })
    .eq("round_id", round.id);

  if ((count ?? 0) > 0 && round.headline_result) {
    await supabase
      .from("arena_rounds")
      .update({
        status: "resolved",
        resolved_at: round.resolved_at ?? new Date().toISOString(),
      })
      .eq("id", round.id)
      .neq("status", "resolved");
    await recomputeFanScore(supabase, round.match_id);
    return;
  }

  const { data: pickRows, error } = await supabase
    .from("arena_picks")
    .select(
      "id, user_id, role, delivery, target_zone, marking, keeper, created_at",
    )
    .eq("round_id", round.id)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Arena picks load:", error.message);
    return;
  }

  const picks = (pickRows ?? []) as PickRow[];
  const attacks = picks
    .map(asAttack)
    .filter((row): row is AttackPick => row != null)
    .sort((a, b) => a.user_id.localeCompare(b.user_id));
  const defenses = picks
    .map(asDefense)
    .filter((row): row is DefensePick => row != null)
    .sort((a, b) => a.user_id.localeCompare(b.user_id));

  const pairs = pairFans(attacks, defenses);
  const resolvedPairs =
    pairs.length > 0 ? pairs : [{ attack: null, defense: null }];

  const attackClub =
    round.attacking_side === "home" ? clubs.home : clubs.away;
  const defenseClub =
    round.attacking_side === "home" ? clubs.away : clubs.home;

  const outcomeRows = resolvedPairs.map((pair, index) => {
    const attack = pair.attack?.choice ?? DEFAULT_ATTACK;
    const defense = pair.defense?.choice ?? DEFAULT_DEFENSE;
    const result = resolveCorner(
      attack,
      defense,
      rngFromSeed(hashSeed(`${round.id}:${index}`)),
    );
    const table = pointsFor(result);
    return {
      round_id: round.id,
      match_id: round.match_id,
      pair_index: index,
      attacking_side: round.attacking_side,
      attack_user_id: pair.attack?.user_id ?? null,
      defense_user_id: pair.defense?.user_id ?? null,
      result,
      attack_points: pair.attack ? table.attack : 0,
      defense_points: pair.defense ? table.defense : 0,
      commentary: templateCommentary({
        result,
        attackClub,
        defenseClub,
        attack,
        defense,
      }),
      delivery: attack.delivery,
      target_zone: attack.target,
      marking: defense.marking,
      keeper: defense.keeper,
    };
  });

  const { error: insertError } = await supabase
    .from("arena_outcomes")
    .insert(outcomeRows);
  if (insertError && insertError.code !== "23505") {
    console.error("Arena outcomes:", insertError.message);
    return;
  }

  const results = outcomeRows.map((row) => row.result);
  const headline = headlineResult(results) ?? "cleared";
  const headlineRow =
    outcomeRows.find((row) => row.result === headline) ?? outcomeRows[0]!;
  const commentary = await commentaryLine({
    result: headline,
    attackClub,
    defenseClub,
    attack: {
      delivery: headlineRow.delivery as Delivery,
      target: headlineRow.target_zone as TargetZone,
    },
    defense: {
      marking: headlineRow.marking as Marking,
      keeper: headlineRow.keeper as KeeperPos,
    },
  });

  const tally = (result: ArenaResult) =>
    results.filter((item) => item === result).length;

  await supabase
    .from("arena_rounds")
    .update({
      status: "resolved",
      resolved_at: new Date().toISOString(),
      headline_result: headline,
      commentary,
      attack_count: attacks.length,
      defense_count: defenses.length,
      goal_count: tally("goal"),
      saved_count: tally("saved"),
      cleared_count: tally("cleared"),
      wide_count: tally("wide"),
    })
    .eq("id", round.id);

  await recomputeFanScore(supabase, round.match_id);
}

async function recomputeFanScore(supabase: SupabaseClient, matchId: string) {
  const { data, error } = await supabase
    .from("arena_outcomes")
    .select("attacking_side, attack_points, defense_points")
    .eq("match_id", matchId);
  if (error) {
    if (!missingTable(error.message)) {
      console.error("Arena score load:", error.message);
    }
    return;
  }
  const score = tallyFanScore(
    (data ?? []).map((row) => ({
      attackingSide: row.attacking_side as PitchSide,
      attackPoints: row.attack_points,
      defensePoints: row.defense_points,
    })),
  );
  const { error: upsertError } = await supabase.from("arena_fan_scores").upsert(
    {
      match_id: matchId,
      home_points: score.home,
      away_points: score.away,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "match_id" },
  );
  if (upsertError && !missingTable(upsertError.message)) {
    console.error("Arena score save:", upsertError.message);
  }
}

export async function resolveDueArenas(
  supabase: SupabaseClient,
  now = new Date(),
): Promise<number> {
  const { data, error } = await supabase
    .from("arena_rounds")
    .select(
      "id, match_id, minute, attacking_side, corner_side, status, source, opens_at, locks_at, resolved_at, headline_result, commentary, attack_count, defense_count, goal_count, saved_count, cleared_count, wide_count",
    )
    .in("status", ["open", "locked"])
    .lte("locks_at", now.toISOString())
    .limit(20);

  if (error) {
    if (!missingTable(error.message)) {
      console.error("Arena due load:", error.message);
    }
    return 0;
  }

  let resolved = 0;
  for (const round of (data ?? []) as RoundRow[]) {
    if (round.status === "open") {
      const { data: locked, error: lockError } = await supabase
        .from("arena_rounds")
        .update({ status: "locked" })
        .eq("id", round.id)
        .eq("status", "open")
        .select("id")
        .maybeSingle();
      if (lockError || !locked) continue;
    }

    const { data: match } = await supabase
      .from("matches")
      .select("home_team, away_team")
      .eq("id", round.match_id)
      .maybeSingle();
    if (!match) continue;

    await finishRound(supabase, round, {
      home: match.home_team,
      away: match.away_team,
    });
    resolved += 1;
  }
  return resolved;
}

export async function openDemoCorner(
  supabase: SupabaseClient,
  matchId: string,
  side: PitchSide = "home",
): Promise<{ ok: true; roundId: string } | { ok: false; error: string }> {
  const { data: open } = await supabase
    .from("arena_rounds")
    .select("id")
    .eq("match_id", matchId)
    .eq("status", "open")
    .maybeSingle();
  if (open) return { ok: false, error: "A corner is already live for this match." };

  const now = Date.now();
  const { data, error } = await supabase
    .from("arena_rounds")
    .insert({
      match_id: matchId,
      external_event_id: `demo-${now}`,
      minute: null,
      attacking_side: side,
      corner_side: side === "home" ? "right" : "left",
      status: "open",
      source: "demo",
      locks_at: new Date(now + ROUND_MS).toISOString(),
    })
    .select("id")
    .single();

  if (error) {
    return {
      ok: false,
      error: missingTable(error.message)
        ? "Run supabase/migrations/019_dead_ball_arena.sql in the Supabase SQL editor."
        : error.message,
    };
  }
  return { ok: true, roundId: data.id };
}

const EMPTY_BOARD: ArenaBoard = {
  ready: false,
  fanScore: { home: 0, away: 0 },
  openRound: null,
  latestRound: null,
  myPick: null,
  myOutcome: null,
  allegiance: "neutral",
  supportedTeam: null,
};

export async function loadArenaBoard(
  supabase: SupabaseClient,
  match: { id: string; homeTeam: string; awayTeam: string },
  userId: string | null,
): Promise<ArenaBoard> {
  const [{ data: score, error: scoreError }, { data: rounds, error: roundError }] =
    await Promise.all([
      supabase
        .from("arena_fan_scores")
        .select("home_points, away_points")
        .eq("match_id", match.id)
        .maybeSingle(),
      supabase
        .from("arena_rounds")
        .select(
          "id, match_id, minute, attacking_side, corner_side, status, source, opens_at, locks_at, resolved_at, headline_result, commentary, attack_count, defense_count, goal_count, saved_count, cleared_count, wide_count",
        )
        .eq("match_id", match.id)
        .order("opens_at", { ascending: false })
        .limit(1),
    ]);

  if (scoreError || roundError) {
    const message = scoreError?.message ?? roundError?.message ?? "";
    if (!missingTable(message)) console.error("Arena board:", message);
    return EMPTY_BOARD;
  }

  let supportedTeam: string | null = null;
  if (userId) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("supported_team")
      .eq("id", userId)
      .maybeSingle();
    supportedTeam = profile?.supported_team ?? null;
  }

  const latest = (rounds?.[0] as RoundRow | undefined) ?? null;
  const open = latest && latest.status !== "resolved" ? latest : null;

  let myPick: ArenaPickView | null = null;
  let myOutcome: ArenaOutcomeView | null = null;
  if (userId && latest) {
    const { data: pick } = await supabase
      .from("arena_picks")
      .select("role, delivery, target_zone, marking, keeper")
      .eq("round_id", latest.id)
      .eq("user_id", userId)
      .maybeSingle();
    if (pick) {
      myPick = {
        role: pick.role,
        delivery: pick.delivery,
        target: pick.target_zone,
        marking: pick.marking,
        keeper: pick.keeper,
      };
    }

    if (latest.status === "resolved") {
      const { data: outcomes } = await supabase
        .from("arena_outcomes")
        .select(
          "result, commentary, delivery, target_zone, marking, keeper, attack_user_id, defense_user_id",
        )
        .eq("round_id", latest.id)
        .or(`attack_user_id.eq.${userId},defense_user_id.eq.${userId}`)
        .limit(1);
      const mine = outcomes?.[0];
      if (
        mine?.delivery &&
        mine.target_zone &&
        mine.marking &&
        mine.keeper
      ) {
        myOutcome = {
          result: mine.result as ArenaResult,
          commentary: mine.commentary,
          attack: { delivery: mine.delivery, target: mine.target_zone },
          defense: { marking: mine.marking, keeper: mine.keeper },
        };
      }
    }
  }

  const attacking = (open ?? latest)?.attacking_side ?? "home";

  return {
    ready: true,
    fanScore: {
      home: score?.home_points ?? 0,
      away: score?.away_points ?? 0,
    },
    openRound: open ? mapRound(open) : null,
    latestRound: latest ? mapRound(latest) : null,
    myPick,
    myOutcome,
    allegiance: allegianceFor(supportedTeam, match, attacking),
    supportedTeam,
  };
}
