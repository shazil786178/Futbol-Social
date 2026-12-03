export const DELIVERIES = ["inswinger", "outswinger", "short", "near_post"] as const;
export const TARGETS = ["near_post", "far_post", "penalty_spot", "edge", "short_run"] as const;
export const MARKINGS = ["zonal", "man"] as const;
export const KEEPERS = ["near_post", "centre", "far_post"] as const;
export const ARENA_RESULTS = ["goal", "saved", "cleared", "wide"] as const;

export type Delivery = (typeof DELIVERIES)[number];
export type TargetZone = (typeof TARGETS)[number];
export type Marking = (typeof MARKINGS)[number];
export type KeeperPos = (typeof KEEPERS)[number];
export type ArenaResult = (typeof ARENA_RESULTS)[number];
export type PitchSide = "home" | "away";
export type CornerSide = "left" | "right";

export type AttackChoice = {
  delivery: Delivery;
  target: TargetZone;
};

export type DefenseChoice = {
  marking: Marking;
  keeper: KeeperPos;
};

export const ROUND_MS = 25_000;

/** A corner only opens a battle if ESPN reported it this recently. */
export const CORNER_FRESH_MS = 120_000;

export const DEFAULT_ATTACK: AttackChoice = {
  delivery: "inswinger",
  target: "penalty_spot",
};

export const DEFAULT_DEFENSE: DefenseChoice = {
  marking: "zonal",
  keeper: "centre",
};

export const DELIVERY_LABEL: Record<Delivery, string> = {
  inswinger: "Inswinger",
  outswinger: "Outswinger",
  short: "Short corner",
  near_post: "Near-post flick",
};

export const TARGET_LABEL: Record<TargetZone, string> = {
  near_post: "Near post",
  far_post: "Far post",
  penalty_spot: "Penalty spot",
  edge: "Edge of the box",
  short_run: "Short-corner run",
};

export const MARKING_LABEL: Record<Marking, string> = {
  zonal: "Zonal",
  man: "Man-mark",
};

export const KEEPER_LABEL: Record<KeeperPos, string> = {
  near_post: "Near post",
  centre: "Central",
  far_post: "Far post",
};

export const RESULT_LABEL: Record<ArenaResult, string> = {
  goal: "Goal",
  saved: "Saved",
  cleared: "Cleared",
  wide: "Wide",
};
