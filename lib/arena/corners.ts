import { CORNER_FRESH_MS, type CornerSide, type PitchSide } from "./types";

export type RawCorner = {
  externalId: string;
  minute: number | null;
  teamName: string;
  wallclock: string | null;
  cornerSide: CornerSide;
  text: string;
};

type CommentaryPlay = {
  id?: string;
  type?: { type?: string; text?: string };
  text?: string;
  clock?: { displayValue?: string };
  team?: { displayName?: string };
  wallclock?: string;
  fieldPositionY?: number;
};

export type CommentaryItem = {
  text?: string;
  play?: CommentaryPlay;
};

const STOP = new Set(["fc", "afc", "cf", "sc", "ac"]);

function tokens(name: string): string[] {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token && !STOP.has(token));
}

export function parseMinute(clock?: string | null): number | null {
  if (!clock) return null;
  const match = clock.match(/(\d+)\s*'\s*(?:\+\s*(\d+))?/);
  if (!match) {
    const bare = clock.match(/(\d+)/);
    return bare ? Number.parseInt(bare[1]!, 10) : null;
  }
  const base = Number.parseInt(match[1]!, 10);
  const added = match[2] ? Number.parseInt(match[2], 10) : 0;
  return base + added;
}

/**
 * Pull corner awards out of an ESPN summary `commentary` array.
 * Shot commentary that merely says "bottom left corner" is not a corner.
 */
export function extractCorners(commentary: CommentaryItem[]): RawCorner[] {
  const seen = new Set<string>();
  const corners: RawCorner[] = [];

  for (const item of commentary) {
    const play = item.play;
    if (!play?.id) continue;
    if (play.type?.type !== "corner-awarded") continue;
    if (seen.has(play.id)) continue;
    const teamName = play.team?.displayName?.trim();
    if (!teamName) continue;
    seen.add(play.id);
    corners.push({
      externalId: `espn-corner-${play.id}`,
      minute: parseMinute(play.clock?.displayValue),
      teamName,
      wallclock: play.wallclock ?? null,
      cornerSide: (play.fieldPositionY ?? 0) >= 50 ? "right" : "left",
      text: play.text ?? item.text ?? "Corner",
    });
  }

  return corners;
}

export function isFreshCorner(
  wallclock: string | null,
  now: number,
  freshMs: number = CORNER_FRESH_MS,
): boolean {
  if (!wallclock) return false;
  const at = Date.parse(wallclock);
  if (Number.isNaN(at)) return false;
  const age = now - at;
  return age >= -15_000 && age <= freshMs;
}

/** Which side of our fixture is taking the corner. Null if we cannot tell. */
export function attackingSide(
  teamName: string,
  home: string,
  away: string,
): PitchSide | null {
  const team = teamName.toLowerCase();
  const homeName = home.toLowerCase();
  const awayName = away.toLowerCase();
  const homeIncludes = homeName.includes(team) || team.includes(homeName);
  const awayIncludes = awayName.includes(team) || team.includes(awayName);
  if (homeIncludes && !awayIncludes) return "home";
  if (awayIncludes && !homeIncludes) return "away";

  const teamTokens = new Set(tokens(teamName));
  const score = (name: string) => {
    let shared = 0;
    for (const token of tokens(name)) {
      if (teamTokens.has(token)) shared += token.length >= 4 ? 2 : 1;
    }
    return shared;
  };
  const homeScore = score(home);
  const awayScore = score(away);
  if (homeScore === awayScore) return null;
  if (Math.max(homeScore, awayScore) < 2) return null;
  return homeScore > awayScore ? "home" : "away";
}
