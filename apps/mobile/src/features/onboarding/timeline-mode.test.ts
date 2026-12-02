import assert from "node:assert/strict";
import { test } from "node:test";

import { previewGoal } from "@mirra/contracts";

import { TIMELINE_MODES, countWords, commitButtons } from "@/content/onboarding-v3";

import { toGoalPreviewAnswers, type GoalSource } from "./goal-preview";
import {
  chartDrawPlan,
  commitPlan,
  createRunGuard,
  rowRevealDelays,
  weekRevealPlan,
} from "./reveal-motion";
import { buildTimelineV3, sessionTarget, timelineLayout, timelineMode } from "./timeline-mode";
import type { TimelineContext } from "./timeline-view";
import type { GoalId } from "./types";

const TODAY = "2026-11-04";
const src: GoalSource = {
  goal: "lose_fat",
  experience: "some_months",
  sex: "male",
  age: 29,
  heightCm: 180,
  weightKg: 82,
  goalWeightKg: 75,
  pace: "steady",
  trainingDays: [true, true, false, true, true, false, false],
  weightUnit: "kg",
};
const ctx: TimelineContext = {
  unit: "kg",
  goalLabel: "Lose fat",
  paceLabel: "Steady",
  experienceLabel: "Some months",
  sessions: 4,
  sessionMinutes: 45,
  kcal: 2250,
  proteinG: 150,
};
const v3 = (s: Partial<GoalSource>) => {
  const full = { ...src, ...s };
  return buildTimelineV3(full.goal, previewGoal(toGoalPreviewAnswers(full), TODAY), { ...ctx, unit: full.weightUnit });
};

test("mode: every goal × engine kind lands on a mode its goal allows", () => {
  const goals: GoalId[] = ["lose_fat", "build_muscle", "recomp", "performance", "consistent"];
  for (const g of goals) {
    for (const k of ["eta", "horizon", "hold"] as const) {
      const m = timelineMode(g, k);
      if (g === "lose_fat" || g === "build_muscle") assert.equal(m, k, `${g}/${k}`);
      else assert.ok(TIMELINE_MODES[g].includes(m), `${g}/${k} → ${m}`);
    }
  }
});

test("layout: weight chart for eta/horizon, band for hold, milestones-only for strength/consistency", () => {
  assert.equal(timelineLayout("eta"), "chart");
  assert.equal(timelineLayout("horizon"), "chart");
  assert.equal(timelineLayout("hold"), "band");
  assert.equal(timelineLayout("milestones"), "milestones");
  assert.equal(timelineLayout("consistency"), "milestones");
});

test("lose fat: eta chart, dated bubble, chart ends, v3 commit line (S43c)", () => {
  const t = v3({});
  assert.equal(t.mode, "eta");
  assert.equal(t.layout, "chart");
  assert.equal(t.bubble, "Mar 6. Here's the path.");
  assert.equal(t.commitLine, "4 workouts a week. Log my meals.");
  assert.deepEqual(t.ends, { start: "82 kg", end: "75 kg" });
  assert.ok(t.view.chart);
  assert.deepEqual(t.rows, []);
});

test("build muscle: eta chart; skipped goal weight → horizon chart with 12-week end", () => {
  const b = v3({ goal: "build_muscle", goalWeightKg: 86 });
  assert.equal(b.mode, "eta");
  assert.equal(b.commitLine, "4 workouts a week. Hit my protein.");
  const h = v3({ goal: "build_muscle", goalWeightKg: null });
  assert.equal(h.mode, "horizon");
  assert.equal(h.layout, "chart");
  assert.equal(h.bubble, "Here's the path.");
  assert.equal(h.ends!.start, "82 kg");
  assert.match(h.ends!.end!, /^~\d+(\.\d)? kg$/);
});

test("recomp: hold band card, no chart draw ends", () => {
  const t = v3({ goal: "recomp", goalWeightKg: 82 });
  assert.equal(t.mode, "hold");
  assert.equal(t.layout, "band");
  assert.equal(t.bubble, "Same scale. New shape.");
  assert.equal(t.commitLine, "4 workouts a week.");
  assert.equal(t.ends, null);
  assert.equal(t.view.stats[0]!.value, "82 kg");
});

test("strength: milestones only, S43b rows and dates from the start date", () => {
  const t = v3({ goal: "performance", goalWeightKg: null });
  assert.equal(t.mode, "milestones");
  assert.equal(t.layout, "milestones");
  assert.equal(t.bubble, "Strength climbs first.");
  assert.equal(t.commitLine, "4 workouts a week. Log every set.");
  assert.deepEqual(
    t.rows.map((r) => [r.title, r.detail, r.date, r.final]),
    [
      ["Strength usually climbs first", "Weeks 2–6", "Nov 18 – Dec 16", false],
      ["First tier", "After 2 logged sessions", "Soon", false],
      ["30-day check", "13 of 17 sessions", "Dec 4", true],
    ],
  );
});

test("consistency: habit milestones 14 / 30 / 66 days (S43b numbers)", () => {
  const t = v3({ goal: "consistent", goalWeightKg: null });
  assert.equal(t.mode, "consistency");
  assert.equal(t.bubble, "Show up. I'll keep count.");
  assert.equal(t.commitLine, "Show up 4 days this week.");
  assert.deepEqual(
    t.rows.map((r) => [r.title, r.detail, r.date]),
    [
      ["Two weeks in", "6 of 8 sessions", "Nov 18"],
      ["30 days", "13 of 17 sessions", "Dec 4"],
      ["Habit window", "About 66 days, varies a lot", "Jan 9"],
    ],
  );
});

test("session targets: 75 % of planned sessions, at least one", () => {
  assert.deepEqual(sessionTarget(4, 14), { total: 8, hit: 6 });
  assert.deepEqual(sessionTarget(3, 30), { total: 13, hit: 10 });
  assert.deepEqual(sessionTarget(0, 14), { total: 2, hit: 2 });
});

test("words: bubble + commit line + buttons ≤15 on every variant", () => {
  const cases: Partial<GoalSource>[] = [
    {},
    { goalWeightKg: null },
    { goal: "build_muscle", goalWeightKg: 86 },
    { goal: "recomp", goalWeightKg: 82 },
    { goal: "performance", goalWeightKg: null },
    { goal: "consistent", goalWeightKg: null },
  ];
  for (const c of cases) {
    const t = v3(c);
    const n = [t.bubble, t.commitLine, ...commitButtons].reduce((a, s) => a + countWords(s), 0);
    assert.ok(n <= 15, `${t.mode}: ${n} words`);
  }
});

test("gating: reduced motion → static (no stagger, no draw-on, no row rise)", () => {
  assert.equal(weekRevealPlan(true), null);
  assert.equal(chartDrawPlan(true), null);
  assert.equal(rowRevealDelays(true, 3), null);
});

test("week reveal stagger: day pills 40 ms apart, cards after the last pill", () => {
  const p = weekRevealPlan(false)!;
  assert.deepEqual(p.days, [0, 40, 80, 120, 160, 200, 240]);
  assert.deepEqual(p.cards, [320, 380, 440]);
  assert.equal(p.cardMs, 280);
  assert.equal(p.rise, 12);
});

test("chart draw: line 900 ms after the band, goal dot pops last", () => {
  const c = chartDrawPlan(false)!;
  assert.equal(c.lineMs, 900);
  assert.equal(c.dotDelayMs, c.lineDelayMs + c.lineMs);
  assert.equal(c.totalMs, c.dotDelayMs + c.dotMs);
  assert.deepEqual(rowRevealDelays(false, 3), [120, 200, 280]);
});

test("commit: clip length normally, 600 ms poster under reduced motion, failsafe after", () => {
  assert.deepEqual(commitPlan(false, 1600), { clip: true, waitMs: 1600, failsafeMs: 2800 });
  assert.deepEqual(commitPlan(true, 1600), { clip: true, waitMs: 600, failsafeMs: 1800 });
});

test("run guard: stale tokens are dropped after a new run or cancel", () => {
  const g = createRunGuard();
  const a = g.next();
  assert.ok(g.isCurrent(a));
  const b = g.next();
  assert.ok(!g.isCurrent(a));
  assert.ok(g.isCurrent(b));
  g.cancel();
  assert.ok(!g.isCurrent(b));
});
