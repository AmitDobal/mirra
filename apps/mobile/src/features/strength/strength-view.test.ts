import assert from "node:assert/strict";
import { test } from "node:test";

import type { MuscleStrengthResponse, StrengthOverviewResponse, TierStanding } from "@mirra/contracts";

import {
  anatomySex,
  bestSetText,
  DIVISION_LEGEND,
  formatLoad,
  groupRows,
  ladderRows,
  muscleDetailView,
  muscleForGroup,
  overallView,
  pickMuscle,
  placeOf,
  teaserView,
  tierSteps,
  unlockPct,
  unlockProgress,
} from "./strength-view.ts";

const st = (step: number, tier: TierStanding["tier"], division: TierStanding["division"], label: string, progressToNext: number | null = 0.6): TierStanding => ({
  step, tier, division, label, pct: 42, progressToNext,
});

const GOLD_III = st(9, "gold", 3, "Gold III");
const SILVER_II = st(7, "silver", 2, "Silver II");

const overview = (over: Partial<StrengthOverviewResponse> = {}): StrengthOverviewResponse => ({
  standardsVersion: "2026.11-v1",
  units: "imperial",
  needsBodyweight: false,
  overall: null,
  unlock: { ranked: 3, rankedNeeded: 8, groups: 2, groupsNeeded: 5 },
  groups: [
    { id: "chest", standing: GOLD_III },
    { id: "shoulders", standing: null },
    { id: "arms", standing: null },
    { id: "back", standing: SILVER_II },
    { id: "core", standing: null },
    { id: "legs", standing: null },
  ],
  muscles: [
    { id: "chest", standing: GOLD_III },
    { id: "lats", standing: SILVER_II },
    { id: "upper_back", standing: st(8, "silver", 1, "Silver I") },
    { id: "abs", standing: null },
  ],
  ...over,
});

test("placeOf maps API division 3 → III, Legendary → null division", () => {
  assert.deepEqual(placeOf(GOLD_III), { tier: "gold", division: "III" });
  assert.deepEqual(placeOf(st(21, "legendary", null, "Legendary", null)), { tier: "legendary", division: null });
  assert.equal(placeOf(null), null);
});

test("overall ranked: ring = progress to next division, lime line `62% → Silver I`", () => {
  const v = overallView(overview({ overall: st(7, "silver", 2, "Silver II", 0.62), unlock: { ranked: 9, rankedNeeded: 8, groups: 5, groupsNeeded: 5 } }));
  assert.equal(v.kind, "ranked");
  assert.equal(v.title, "Silver II");
  assert.equal(v.pct, 62);
  assert.equal(v.line, "62% → Silver I");
  assert.equal(v.info, null);
});

test("overall top tier reached: full ring, `Top tier`, no next label", () => {
  const v = overallView(overview({ overall: st(21, "legendary", null, "Legendary", null) }));
  assert.equal(v.kind, "ranked");
  assert.equal(v.pct, 100);
  assert.equal(v.line, "Top tier");
});

test("overall new user with no lifts: empty, ring 0, short line", () => {
  const v = overallView(overview({ unlock: { ranked: 0, rankedNeeded: 8, groups: 0, groupsNeeded: 5 } }));
  assert.equal(v.kind, "empty");
  assert.equal(v.pct, 0);
  assert.equal(v.line, "Your first workout ranks you");
  assert.equal(v.place, null);
});

test("overall locked (one muscle only): lifts progress first, then groups; rules behind (i)", () => {
  const lifts = overallView(overview());
  assert.equal(lifts.kind, "locked");
  assert.equal(lifts.line, "3/8 lifts");
  assert.equal(lifts.pct, 38);
  assert.match(lifts.info ?? "", /8 lifts across 5 muscle groups/);
  const groups = overallView(overview({ unlock: { ranked: 9, rankedNeeded: 8, groups: 4, groupsNeeded: 5 } }));
  assert.equal(groups.line, "4/5 groups");
  assert.equal(groups.pct, 80);
  assert.equal(unlockProgress({ ranked: 9, rankedNeeded: 8, groups: 4, groupsNeeded: 5 }), "4/5 groups");
  assert.equal(unlockPct({ ranked: 0, rankedNeeded: 0, groups: 0, groupsNeeded: 0 }), 0);
});

test("overall without bodyweight wins over any tier: Add weight state + (i)", () => {
  const v = overallView(overview({ needsBodyweight: true, overall: SILVER_II }));
  assert.equal(v.kind, "bodyweight");
  assert.equal(v.place, null);
  assert.equal(v.line, null);
  assert.ok(v.info);
});

test("anatomy art: female only for a female profile; prefer-not / unknown → male", () => {
  assert.equal(anatomySex("female"), "female");
  assert.equal(anatomySex("male"), "male");
  assert.equal(anatomySex("unspecified"), "male");
  assert.equal(anatomySex(null), "male");
});

test("tierSteps keeps ranked muscles only; grid in s58 order with dash for unranked", () => {
  assert.deepEqual(tierSteps(overview()), { chest: 9, lats: 7, upper_back: 8 });
  const rows = groupRows(overview());
  assert.deepEqual(rows.map((r) => r.name), ["Chest", "Back", "Shoulders", "Arms", "Legs", "Core"]);
  assert.equal(rows[1]?.label, "Silver II");
  assert.equal(rows[5]?.label, "Log a lift");
  assert.equal(rows[5]?.a11y, "Core, Not ranked yet");
  assert.equal(rows[5]?.place, null);
});

test("all untrained / missing groups in the response: six unranked tiles, no throw", () => {
  const rows = groupRows(overview({ groups: [], muscles: [] }));
  assert.equal(rows.length, 6);
  assert.ok(rows.every((r) => r.place === null && r.label === "Log a lift"));
  assert.deepEqual(tierSteps(overview({ muscles: [] })), {});
});

test("pickMuscle prefers the highest ranked id, falls back to the first", () => {
  const steps = tierSteps(overview());
  assert.equal(pickMuscle(["lats", "upper_back"], steps), "upper_back");
  assert.equal(pickMuscle(["front_delts", "side_delts"], steps), "front_delts");
  assert.equal(muscleForGroup("back", steps), "upper_back");
  assert.equal(muscleForGroup("core", steps), "abs");
});

test("formatLoad + bestSetText respect units; bodyweight-only sets read as reps", () => {
  assert.equal(formatLoad(79.4, "imperial"), "175 lb");
  assert.equal(formatLoad(80, "metric"), "80 kg");
  assert.equal(formatLoad(22.4, "metric"), "22.5 kg");
  assert.equal(bestSetText({ weightKg: 79.4, reps: 8 }, "imperial"), "175 lb × 8");
  assert.equal(bestSetText({ weightKg: null, reps: 25 }, "imperial"), "25 reps");
  assert.equal(bestSetText({ weightKg: 0, reps: 12 }, "metric"), "12 reps");
  assert.equal(bestSetText({ weightKg: 40, reps: 0 }, "metric"), null);
  assert.equal(bestSetText(null, "metric"), null);
});

const chestDetail = (over: Partial<MuscleStrengthResponse> = {}): MuscleStrengthResponse => ({
  id: "chest",
  group: "chest",
  units: "metric",
  standing: GOLD_III,
  next: { toLabel: "Gold II", exerciseId: "bench_press", exerciseName: "Bench press", weightKg: 100, reps: 8, sessions: 2, display: "100 kg × 8" },
  contributors: [
    { exerciseId: "bench_press", name: "Bench press", involvementPct: 70, sets90d: 12, standing: GOLD_III, bestSet: { weightKg: 95, reps: 8 } },
    { exerciseId: "push_up", name: "Push-up", involvementPct: 60, sets90d: 4, standing: null, bestSet: { weightKg: null, reps: 25 } },
    { exerciseId: "tag:cable fly", name: "Cable Fly", involvementPct: 80, sets90d: 0, standing: null, bestSet: null },
  ],
  ...over,
});

test("muscle sheet: TO bar, NEXT card verbatim, lifts with best sets", () => {
  const v = muscleDetailView(chestDetail());
  assert.equal(v.title, "Gold III");
  assert.deepEqual(v.progress, { label: "To Gold II", pct: 60 });
  assert.deepEqual(v.next, { display: "100 kg × 8", exercise: "Bench press" });
  assert.equal(v.contributors[0]?.detail, "best 95 kg × 8");
  assert.equal(v.contributors[1]?.detail, "best 25 reps");
  assert.equal(v.contributors[2]?.detail, null);
  assert.equal(v.contributors[2]?.place, null);
  assert.equal(v.note, null);
});

test("muscle sheet: unranked muscle and Legendary have no bar", () => {
  const un = muscleDetailView(chestDetail({ standing: null, next: null, contributors: [] }));
  assert.equal(un.progress, null);
  assert.equal(un.title, "Not ranked yet");
  assert.equal(un.note, "Log a lift to rank it.");
  const top = muscleDetailView(chestDetail({ standing: st(21, "legendary", null, "Legendary", null), next: null }));
  assert.equal(top.progress, null);
  assert.equal(top.next, null);
});

test("teaser: label when unlocked, n/8 to unlock otherwise", () => {
  assert.equal(teaserView(overview()).title, "3/8 to unlock");
  assert.equal(teaserView(overview({ overall: SILVER_II })).title, "Silver II");
  assert.equal(teaserView(null).place, null);
});

test("ladder: Legendary first; above you dimmed, You row with division, lime track from you down", () => {
  const rows = ladderRows(SILVER_II);
  assert.deepEqual(rows.map((r) => r.tier), ["legendary", "elite", "diamond", "platinum", "gold", "silver", "bronze", "iron"]);
  assert.deepEqual(rows.find((r) => r.tier === "silver"), { tier: "silver", state: "current", pill: "You · II", lime: true });
  assert.equal(rows.find((r) => r.tier === "gold")?.state, "ahead");
  assert.equal(rows.find((r) => r.tier === "gold")?.lime, false);
  assert.equal(rows.find((r) => r.tier === "iron")?.state, "reached");
});

test("ladder: no overall tier → no You row, grey track; Legendary → `You` without division", () => {
  const none = ladderRows(null);
  assert.equal(none.some((r) => r.state !== "ahead"), false);
  assert.equal(none.some((r) => r.lime), false);
  const top = ladderRows(st(21, "legendary", null, "Legendary", null));
  assert.equal(top[0]?.pill, "You");
  assert.ok(top.slice(1).every((r) => r.state === "reached"));
});

test("division legend: III → II → I with 1/2/3 lit pips", () => {
  assert.deepEqual(DIVISION_LEGEND, [
    { division: "III", lit: 1 },
    { division: "II", lit: 2 },
    { division: "I", lit: 3 },
  ]);
});
