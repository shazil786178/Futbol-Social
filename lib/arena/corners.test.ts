import assert from "node:assert/strict";
import test from "node:test";
import {
  attackingSide,
  extractCorners,
  isFreshCorner,
  parseMinute,
  type CommentaryItem,
} from "./corners";

const commentary: CommentaryItem[] = [
  {
    text: "Attempt saved. Cole Palmer (Chelsea) left footed shot is saved in the bottom left corner.",
    play: {
      id: "shot-1",
      type: { type: "shot-on-target", text: "Shot On Target" },
      text: "saved in the bottom left corner",
      team: { displayName: "Chelsea" },
      clock: { displayValue: "34'" },
      wallclock: "2026-12-02T20:03:33Z",
    },
  },
  {
    text: "Corner, Chelsea. Conceded by Jefferson Lerma.",
    play: {
      id: "55978017",
      type: { type: "corner-awarded", text: "Corner Awarded" },
      text: "Corner, Chelsea. Conceded by Jefferson Lerma.",
      team: { displayName: "Chelsea" },
      clock: { displayValue: "33'" },
      wallclock: "2026-12-02T20:02:47Z",
      fieldPositionY: 33,
    },
  },
  {
    text: "Corner, Chelsea. Conceded by Jefferson Lerma.",
    play: {
      id: "55978017",
      type: { type: "corner-awarded", text: "Corner Awarded" },
      team: { displayName: "Chelsea" },
      clock: { displayValue: "33'" },
      wallclock: "2026-12-02T20:02:47Z",
      fieldPositionY: 33,
    },
  },
  {
    text: "Corner, Crystal Palace. Conceded by Reece James.",
    play: {
      id: "55980001",
      type: { type: "corner-awarded", text: "Corner Awarded" },
      team: { displayName: "Crystal Palace" },
      clock: { displayValue: "90'+4'" },
      wallclock: "2026-12-02T21:10:00Z",
      fieldPositionY: 81,
    },
  },
];

test("only real corner awards are extracted, once each", () => {
  const corners = extractCorners(commentary);
  assert.equal(corners.length, 2);
  assert.equal(corners[0]?.externalId, "espn-corner-55978017");
  assert.equal(corners[0]?.cornerSide, "left");
  assert.equal(corners[0]?.minute, 33);
  assert.equal(corners[1]?.minute, 94);
  assert.equal(corners[1]?.cornerSide, "right");
  assert.equal(corners[1]?.teamName, "Crystal Palace");
});

test("minute parser keeps stoppage time", () => {
  assert.equal(parseMinute("45'"), 45);
  assert.equal(parseMinute("90'+6'"), 96);
  assert.equal(parseMinute(""), null);
});

test("freshness window ignores old and untimed corners", () => {
  const now = Date.parse("2026-12-02T20:03:00Z");
  assert.equal(isFreshCorner("2026-12-02T20:02:47Z", now), true);
  assert.equal(isFreshCorner("2026-12-02T19:00:00Z", now), false);
  assert.equal(isFreshCorner(null, now), false);
});

test("attacking side distinguishes shared city names", () => {
  assert.equal(attackingSide("Chelsea", "Chelsea", "Crystal Palace"), "home");
  assert.equal(
    attackingSide("Crystal Palace", "Chelsea", "Crystal Palace"),
    "away",
  );
  assert.equal(
    attackingSide("Manchester City", "Manchester United", "Manchester City"),
    "away",
  );
  assert.equal(attackingSide("Liverpool", "Arsenal", "Chelsea"), null);
});
