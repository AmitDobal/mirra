/**
 * AMI-229 break-proof cases for the r5 Fuel / History / Progress / Goal / Strength view models:
 * free vs Pro, empty / one / many, lb vs kg, and the copy rules (no `N/A`, no banned words).
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { goalCopy } from "../content/goal";
import { profileCopy } from "../content/profile";
import { rankCopy } from "../content/rank";
import { strengthCopy } from "../content/strength";
import { heroLabels, macroRing, railCardWidth, scanEntry, waterLine, type HeroView } from "./fuel/parts/fuel-model";
import { daysLeft } from "./goal/goal-v3";
import { emptyLine, proteinTile } from "./history/history-view";
import { scaledText, trendPoints, weightHero } from "./progress/progress-model";

test("meal scan gate: Pro goes to the scan route, free always gets the Pro sheet (no AI call)", () => {
  for (const mode of ["camera", "gallery", "describe"] as const) {
    assert.equal(scanEntry(mode, true), `/(tabs)/meal-snap?mode=${mode}`);
    assert.equal(scanEntry(mode, false), "pro-sheet");
  }
});

test("fuel hero: left, over and no-target states never show a lone number", () => {
  const hero = (over: boolean, sub: string | null) => ({ value: 1180, over, sub }) as unknown as HeroView;
  assert.equal(heroLabels(hero(false, "of 2,400")).tag, "Left today");
  assert.equal(heroLabels(hero(true, "of 2,400")).tag, "Over today");
  assert.deepEqual(
    [heroLabels(hero(false, null)).tag, heroLabels(hero(false, null)).line],
    ["Eaten today", "kcal · no target yet"],
  );
});

test("macro ring: no target, zero, max and bad input stay drawable", () => {
  assert.deepEqual(macroRing(0, null), { value: 0, target: 0, line: "g eaten" });
  assert.deepEqual(macroRing(142.4, 175), { value: 142, target: 175, line: "of 175 g" });
  assert.equal(macroRing(Number.NaN, 175).value, 0);
  assert.equal(macroRing(-5, 175).value, 0);
  assert.equal(macroRing(9999, 175).value, 9999, "over target is clamped by the ring, not the model");
});

test("water line and plan rail width: small and large screens", () => {
  assert.match(waterLine(500, 2750), / of .* L$/);
  assert.ok(railCardWidth(320) >= 132);
  assert.ok(railCardWidth(320) < railCardWidth(430));
  assert.equal(railCardWidth(Number.NaN), railCardWidth(390));
});

test("history: empty window line and tiles without N/A", () => {
  assert.equal(emptyLine("week"), "Nothing logged this week");
  assert.deepEqual(proteinTile(null), { value: "—", unit: "not logged" });
  assert.deepEqual(proteinTile(141.6), { value: 142, unit: "g a day" });
});

test("weight hero: empty, one weigh-in, change in kg and lb", () => {
  const at = (kg: number, i: number) => ({ kg, loggedAt: 1_700_000_000_000 - i * 86_400_000 });
  assert.equal(weightHero([], "kg").kind, "empty");
  assert.equal(weightHero([at(Number.NaN, 0)], "kg").kind, "empty");
  const one = weightHero([at(80, 0)], "kg");
  assert.deepEqual([one.kind, one.kind === "single" ? scaledText(one.scaled, one.scale) : ""], ["single", "80"]);
  const kg = weightHero([at(78.4, 0), at(79, 1), at(80, 2)], "kg");
  assert.equal(kg.kind, "change");
  if (kg.kind === "change") {
    assert.deepEqual([kg.sign, scaledText(kg.scaled, kg.scale), kg.series.length], ["−", "1.6", 3]);
    assert.ok((kg.series[0] ?? 0) > (kg.series[2] ?? 0), "series runs oldest → newest");
  }
  const lb = weightHero([at(81, 0), at(80, 1)], "lb");
  if (lb.kind === "change") assert.deepEqual([lb.sign, scaledText(lb.scaled, lb.scale)], ["+", "2"]);
  const flat = weightHero([at(80, 0), at(80, 1)], "kg");
  if (flat.kind === "change") assert.deepEqual([flat.sign, scaledText(flat.scaled, flat.scale)], ["", "0"]);
});

test("trend line: fewer than two points or no box draws nothing; flat series does not divide by zero", () => {
  assert.equal(trendPoints([80], 200, 40), "");
  assert.equal(trendPoints([80, 79], 0, 40), "");
  assert.equal(trendPoints([80, Number.NaN], 200, 40), "");
  assert.equal(trendPoints([80, 80, 80], 200, 40).split(" ").length, 3);
  assert.ok(!trendPoints([80, 80], 200, 40).includes("NaN"));
});

test("goal days left: future, today, past and bad dates", () => {
  const now = new Date(2026, 11, 3, 23, 30);
  assert.equal(daysLeft("2026-12-10", now), 7);
  assert.equal(daysLeft("2026-12-03", now), 0);
  assert.equal(daysLeft("2026-11-01", now), 0, "a passed date never goes negative");
  assert.equal(daysLeft("2027-02-18T00:00:00.000Z", now), 77);
  assert.equal(daysLeft(null, now), null);
  assert.equal(daysLeft("soon", now), null);
  assert.equal(goalCopy.v3.daysLeft(1), "day left");
});

test("copy rule C-4: no banned words on the AMI-229 screens", () => {
  const banned = /\b(Recomp|Calibrating|Unranked|Guess)\b/;
  const shown = [
    ...Object.values(goalCopy.screen.goal),
    ...Object.values(goalCopy.screen.status),
    ...Object.values(profileCopy.goal),
    strengthCopy.emptyTitle,
    strengthCopy.unranked,
    strengthCopy.unrankedTile,
    strengthCopy.teaserStart,
    strengthCopy.teaserLocked("0/8"),
    rankCopy.unranked,
    profileCopy.you.startStreak,
    profileCopy.details.add,
  ];
  for (const line of shown) assert.ok(!banned.test(line), line);
  assert.ok(!shown.includes("—") && !shown.includes("N/A"));
});
