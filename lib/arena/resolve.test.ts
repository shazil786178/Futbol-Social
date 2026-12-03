import assert from "node:assert/strict";
import test from "node:test";
import {
  hashSeed,
  outcomeWeights,
  resolveCorner,
  rngFromSeed,
} from "./resolve";
import type { AttackChoice, DefenseChoice } from "./types";

function rate(
  attack: AttackChoice,
  defense: DefenseChoice,
  samples = 800,
): Record<string, number> {
  const counts: Record<string, number> = {
    goal: 0,
    saved: 0,
    cleared: 0,
    wide: 0,
  };
  for (let i = 0; i < samples; i++) {
    const rng = rngFromSeed(hashSeed(`${i}:${attack.delivery}:${defense.keeper}`));
    counts[resolveCorner(attack, defense, rng)] += 1;
  }
  return counts;
}

test("weights stay positive", () => {
  const weights = outcomeWeights(
    { delivery: "near_post", target: "near_post" },
    { marking: "zonal", keeper: "near_post" },
  );
  for (const value of Object.values(weights)) {
    assert.ok(value >= 1);
  }
});

test("the same seed always returns the same result", () => {
  const attack: AttackChoice = { delivery: "outswinger", target: "far_post" };
  const defense: DefenseChoice = { marking: "zonal", keeper: "centre" };
  const once = resolveCorner(attack, defense, rngFromSeed(42));
  const twice = resolveCorner(attack, defense, rngFromSeed(42));
  assert.equal(once, twice);
});

test("a near-post flick is saved more often when the keeper is on that post", () => {
  const attack: AttackChoice = { delivery: "near_post", target: "near_post" };
  const covered = rate(attack, { marking: "zonal", keeper: "near_post" });
  const exposed = rate(attack, { marking: "zonal", keeper: "far_post" });
  assert.ok(covered.saved > covered.goal);
  assert.ok(exposed.goal > covered.goal);
});

test("man-marking a short corner concedes fewer goals than a zonal block", () => {
  const attack: AttackChoice = { delivery: "short", target: "short_run" };
  const zonal = rate(attack, { marking: "zonal", keeper: "centre" });
  const man = rate(attack, { marking: "man", keeper: "centre" });
  assert.ok(zonal.goal > man.goal + 40);
});

test("a far-post keeper faces fewer far-post goals than a near-post keeper", () => {
  const attack: AttackChoice = { delivery: "outswinger", target: "far_post" };
  const home = rate(attack, { marking: "zonal", keeper: "far_post" });
  const wrong = rate(attack, { marking: "zonal", keeper: "near_post" });
  assert.ok(wrong.goal > home.goal);
  assert.ok(home.saved > wrong.saved);
});
