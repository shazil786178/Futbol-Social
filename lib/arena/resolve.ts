import {
  DEFAULT_ATTACK,
  DEFAULT_DEFENSE,
  type ArenaResult,
  type AttackChoice,
  type DefenseChoice,
} from "./types";

export type OutcomeWeights = Record<ArenaResult, number>;

const BASE: OutcomeWeights = {
  goal: 16,
  saved: 27,
  cleared: 36,
  wide: 21,
};

function bump(weights: OutcomeWeights, key: ArenaResult, delta: number) {
  weights[key] = Math.max(1, weights[key] + delta);
}

/**
 * Weights for one attack/defense pairing. Good counters (keeper on the
 * near post against a near-post flick, man-marking a short corner, a zonal
 * block on an inswinger) shift mass toward saved or cleared. Awkward
 * delivery/target mixes drift wide. Nothing is certain.
 */
export function outcomeWeights(
  attack: AttackChoice,
  defense: DefenseChoice,
): OutcomeWeights {
  const weights: OutcomeWeights = { ...BASE };
  const shortRoutine =
    attack.delivery === "short" || attack.target === "short_run";

  if (shortRoutine) {
    if (defense.marking === "man") {
      bump(weights, "goal", -8);
      bump(weights, "cleared", 10);
      bump(weights, "wide", 2);
    } else {
      bump(weights, "goal", 12);
      bump(weights, "cleared", -8);
    }
  }

  if (attack.delivery === "inswinger") {
    if (defense.marking === "zonal") {
      bump(weights, "goal", -6);
      bump(weights, "cleared", 8);
    } else {
      bump(weights, "goal", 8);
      bump(weights, "saved", -3);
    }
  }

  if (attack.delivery === "outswinger") {
    if (defense.marking === "zonal") {
      bump(weights, "goal", 5);
      bump(weights, "cleared", -3);
    } else {
      bump(weights, "goal", -3);
      bump(weights, "cleared", 4);
    }
  }

  if (attack.delivery === "near_post") {
    if (defense.keeper === "near_post") {
      bump(weights, "saved", 16);
      bump(weights, "goal", -10);
    } else if (defense.keeper === "far_post") {
      bump(weights, "goal", 12);
      bump(weights, "saved", -8);
    } else {
      bump(weights, "goal", 4);
      bump(weights, "saved", -2);
    }
  }

  if (attack.target === "near_post" && defense.keeper === "near_post") {
    bump(weights, "saved", 10);
    bump(weights, "goal", -6);
  }
  if (attack.target === "far_post" && defense.keeper === "far_post") {
    bump(weights, "saved", 10);
    bump(weights, "goal", -6);
  }
  if (attack.target === "far_post" && defense.keeper === "near_post") {
    bump(weights, "goal", 9);
    bump(weights, "saved", -6);
  }
  if (attack.target === "near_post" && defense.keeper === "far_post") {
    bump(weights, "goal", 8);
    bump(weights, "saved", -5);
  }
  if (attack.target === "penalty_spot" && defense.keeper === "centre") {
    bump(weights, "saved", 8);
    bump(weights, "goal", -4);
  }
  if (attack.target === "edge" && defense.marking === "zonal") {
    bump(weights, "cleared", 8);
    bump(weights, "goal", -5);
  }

  if (
    attack.delivery === "short" &&
    (attack.target === "far_post" || attack.target === "edge")
  ) {
    bump(weights, "wide", 12);
    bump(weights, "goal", -6);
  }
  if (attack.delivery === "near_post" && attack.target === "far_post") {
    bump(weights, "wide", 10);
    bump(weights, "goal", -4);
  }
  if (attack.delivery === "outswinger" && attack.target === "near_post") {
    bump(weights, "wide", 6);
  }

  return weights;
}

export function resolveCorner(
  attack: AttackChoice = DEFAULT_ATTACK,
  defense: DefenseChoice = DEFAULT_DEFENSE,
  rng: () => number = Math.random,
): ArenaResult {
  const weights = outcomeWeights(attack, defense);
  const entries = Object.entries(weights) as [ArenaResult, number][];
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * total;
  for (const [result, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return result;
  }
  return entries[entries.length - 1]![0];
}

/** Deterministic RNG so a crashed resolve can be replayed with the same seed. */
export function rngFromSeed(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
