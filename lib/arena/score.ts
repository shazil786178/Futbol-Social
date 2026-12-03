import type { ArenaResult, PitchSide } from "./types";

export const OUTCOME_POINTS: Record<
  ArenaResult,
  { attack: number; defense: number }
> = {
  goal: { attack: 3, defense: 0 },
  saved: { attack: 0, defense: 2 },
  cleared: { attack: 0, defense: 1 },
  wide: { attack: 0, defense: 0 },
};

export type FanScore = { home: number; away: number };

export type StoredOutcomePoints = {
  attackingSide: PitchSide;
  attackPoints: number;
  defensePoints: number;
};

export type FanPair<A, D> = {
  attack: A | null;
  defense: D | null;
};

/**
 * Each fan appears in exactly one pairing. The longer queue faces a default
 * opponent (null) rather than giving the shorter side extra rolls.
 */
export function pairFans<A, D>(attacks: A[], defenses: D[]): FanPair<A, D>[] {
  const count = Math.max(attacks.length, defenses.length);
  const pairs: FanPair<A, D>[] = [];
  for (let i = 0; i < count; i++) {
    pairs.push({
      attack: attacks[i] ?? null,
      defense: defenses[i] ?? null,
    });
  }
  return pairs;
}

export function pointsFor(result: ArenaResult) {
  return OUTCOME_POINTS[result];
}

/** Sum stored points. Ghost duels (no human on a side) should already be 0. */
export function tallyFanScore(rows: StoredOutcomePoints[]): FanScore {
  const score: FanScore = { home: 0, away: 0 };
  for (const row of rows) {
    if (row.attackingSide === "home") {
      score.home += row.attackPoints;
      score.away += row.defensePoints;
    } else {
      score.away += row.attackPoints;
      score.home += row.defensePoints;
    }
  }
  return score;
}

const RESULT_PRIORITY: ArenaResult[] = ["goal", "saved", "cleared", "wide"];

/** Most common result. Ties break toward a goal, then a save. */
export function headlineResult(results: ArenaResult[]): ArenaResult | null {
  if (results.length === 0) return null;
  let best: ArenaResult = results[0]!;
  let bestCount = -1;
  for (const result of RESULT_PRIORITY) {
    const count = results.filter((item) => item === result).length;
    if (count > bestCount) {
      best = result;
      bestCount = count;
    }
  }
  return best;
}

const CLUB_TAGS: [string, string][] = [
  ["manchester city", "MCI"],
  ["manchester united", "MUN"],
  ["manchester utd", "MUN"],
  ["nottingham forest", "NFO"],
  ["real madrid", "RMA"],
  ["atletico madrid", "ATM"],
  ["atlético madrid", "ATM"],
  ["real sociedad", "RSO"],
  ["bayern munich", "BAY"],
  ["borussia dortmund", "BVB"],
  ["bayer leverkusen", "B04"],
  ["rb leipzig", "RBL"],
  ["eintracht frankfurt", "SGE"],
  ["paris saint-germain", "PSG"],
  ["inter miami", "MIA"],
  ["inter milan", "INT"],
  ["ac milan", "MIL"],
  ["liverpool", "LIV"],
  ["arsenal", "ARS"],
  ["chelsea", "CHE"],
  ["tottenham", "TOT"],
  ["newcastle", "NEW"],
  ["aston villa", "AVL"],
  ["brighton", "BHA"],
  ["crystal palace", "CRY"],
  ["west ham", "WHU"],
  ["wolverhampton", "WOL"],
  ["barcelona", "BAR"],
  ["sevilla", "SEV"],
  ["villarreal", "VIL"],
  ["juventus", "JUV"],
  ["napoli", "NAP"],
  ["roma", "ROM"],
  ["benfica", "BEN"],
  ["porto", "POR"],
  ["ajax", "AJA"],
];

/** Three-letter tag for the fan-score line, e.g. Liverpool → LIV. */
export function clubTag(name: string): string {
  const key = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  for (const [needle, tag] of CLUB_TAGS) {
    if (key.includes(needle)) return tag;
  }
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^A-Za-z]/g, ""))
    .filter((word) => word && !/^(fc|cf|afc|sc)$/i.test(word));
  const last = words[words.length - 1] ?? name;
  return last.slice(0, 3).toUpperCase();
}

export function formatFanScore(
  homeName: string,
  awayName: string,
  score: FanScore,
): string {
  return `Fans: ${clubTag(homeName)} ${score.home}–${score.away} ${clubTag(awayName)}`;
}
