const TAGS: [string, string][] = [
  ["manchester city", "MCI"],
  ["manchester united", "MUN"],
  ["nottingham forest", "NFO"],
  ["real madrid", "RMA"],
  ["atletico madrid", "ATM"],
  ["atlético madrid", "ATM"],
  ["bayern munich", "BAY"],
  ["borussia dortmund", "BVB"],
  ["bayer leverkusen", "B04"],
  ["paris saint-germain", "PSG"],
  ["inter miami", "MIA"],
  ["inter milan", "INT"],
  ["liverpool", "LIV"],
  ["arsenal", "ARS"],
  ["chelsea", "CHE"],
  ["tottenham", "TOT"],
  ["crystal palace", "CRY"],
  ["barcelona", "BAR"],
  ["juventus", "JUV"],
  ["napoli", "NAP"],
];

export function clubTag(name: string): string {
  const key = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  for (const [needle, tag] of TAGS) {
    if (key.includes(needle)) return tag;
  }
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^A-Za-z]/g, ""))
    .filter((word) => word && !/^(fc|cf|afc|sc)$/i.test(word));
  const last = words[words.length - 1] ?? name;
  return last.slice(0, 3).toUpperCase();
}
