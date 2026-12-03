import assert from "node:assert/strict";
import test from "node:test";
import {
  clubTag,
  formatFanScore,
  headlineResult,
  pairFans,
  pointsFor,
  tallyFanScore,
} from "./score";

test("each fan is paired once and the shorter side is not duplicated", () => {
  const pairs = pairFans(["a1", "a2", "a3"], ["d1"]);
  assert.equal(pairs.length, 3);
  assert.deepEqual(
    pairs.map((pair) => pair.attack),
    ["a1", "a2", "a3"],
  );
  assert.deepEqual(
    pairs.map((pair) => pair.defense),
    ["d1", null, null],
  );
  assert.equal(pairFans([], []).length, 0);
});

test("fan score adds attack points to the taking side and defense points to the other", () => {
  const score = tallyFanScore([
    { attackingSide: "home", attackPoints: 3, defensePoints: 0 },
    { attackingSide: "home", attackPoints: 0, defensePoints: 2 },
    { attackingSide: "away", attackPoints: 3, defensePoints: 0 },
    { attackingSide: "away", attackPoints: 0, defensePoints: 1 },
  ]);
  assert.deepEqual(score, { home: 4, away: 5 });
});

test("a wide and a ghost duel do not move the score", () => {
  assert.deepEqual(pointsFor("wide"), { attack: 0, defense: 0 });
  assert.deepEqual(pointsFor("goal"), { attack: 3, defense: 0 });
  assert.deepEqual(pointsFor("saved"), { attack: 0, defense: 2 });
  assert.deepEqual(pointsFor("cleared"), { attack: 0, defense: 1 });
  const score = tallyFanScore([
    { attackingSide: "away", attackPoints: 0, defensePoints: 0 },
  ]);
  assert.deepEqual(score, { home: 0, away: 0 });
});

test("headline result is the mode, with a goal winning a tie", () => {
  assert.equal(headlineResult(["cleared", "cleared", "wide"]), "cleared");
  assert.equal(headlineResult(["goal", "saved"]), "goal");
  assert.equal(headlineResult([]), null);
});

test("club tags match the scoreline style", () => {
  assert.equal(clubTag("Liverpool"), "LIV");
  assert.equal(clubTag("Manchester City"), "MCI");
  assert.equal(clubTag("Manchester United"), "MUN");
  assert.equal(
    formatFanScore("Liverpool", "Manchester City", { home: 14, away: 9 }),
    "Fans: LIV 14–9 MCI",
  );
});
