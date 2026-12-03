import assert from "node:assert/strict";
import { test } from "node:test";

import type { GoalResponse } from "@mirra/contracts";

import { GOAL_COPY } from "../../content/goal";
import { day35, fixtureInput, responseOf } from "./goal-fixture";
import { buildGoalView } from "./goal-view";
import {
  badgeTitle,
  badgesV3,
  chartInfoText,
  goalCompact,
  goalHeroV3,
  progressPct,
  ringsV3,
  statTilesV3,
} from "./goal-v3";

const view = (body: GoalResponse | null) => buildGoalView({ body, unit: "kg", sessionsPerWeek: 4 });
const d35 = day35();
const v35 = view(d35);

test("hero: target chip, date first, range, ring %", () => {
  const h = goalHeroV3(d35, v35);
  assert.equal(h.chip, "75 kg goal");
  assert.equal(h.title, "Feb 18");
  assert.equal(h.sub, "Feb 11 – Mar 6");
  // 82 → 79.6 trend of 82 → 75: 34 %.
  assert.equal(h.pct, progressPct(82, d35.trendKg, 75));
  assert.ok(h.pct! > 0 && h.pct! < 100);
});

test("progress %: direction-aware, clamped, goal reached = 100, moving away = 0", () => {
  assert.equal(progressPct(82, 78.5, 75), 50);
  assert.equal(progressPct(70, 72.5, 75), 50);
  assert.equal(progressPct(82, 74, 75), 100);
  assert.equal(progressPct(82, 83, 75), 0);
  assert.equal(progressPct(75, 75, 75), 100);
  assert.equal(progressPct(null, 80, 75), null);
  assert.equal(progressPct(82, null, 75), null);
});

test("goal moving away: ring empties, status stays honest (behind, neutral)", () => {
  const away: GoalResponse = { ...d35, trendKg: 83, toGoKg: -8, status: "behind" };
  const v = view(away);
  assert.equal(goalHeroV3(away, v).pct, 0);
  assert.equal(v.status.tone, "neutral");
});

test("goal reached: ring full, to-go 0", () => {
  const done: GoalResponse = { ...d35, trendKg: 75, toGoKg: 0 };
  assert.equal(goalHeroV3(done, view(done)).pct, 100);
  assert.equal(statTilesV3(done, view(done))![2]!.number, "0");
});

test("stat tiles: big numbers, small unit, Now in lime", () => {
  const s = statTilesV3(d35, v35)!;
  assert.deepEqual(s.map((t) => t.label), ["Start", "Now", "To go"]);
  assert.deepEqual(s.map((t) => t.number), ["82", "79.6", "4.6"]);
  assert.deepEqual(s.map((t) => t.lime), [false, true, false]);
  assert.ok(s.every((t) => t.unit === "kg"));
});

test("imperial: hero chip and tiles in lb", () => {
  const body = responseOf(fixtureInput({ units: "imperial" }));
  const v = view(body);
  assert.equal(goalHeroV3(body, v).chip, "165 lb goal");
  assert.equal(statTilesV3(body, v)![0]!.number, "181");
  assert.equal(goalCompact(body, v).line, "165 lb · Feb 18");
});

test("badges: weights as titles, goal badge shows the target", () => {
  const b = badgesV3(d35, v35);
  assert.deepEqual(b.map((x) => x.title), ["First visible change", "78.5 kg", "77.9 kg", "75 kg"]);
  assert.equal(b[3]!.marker, "goal");
  assert.equal(b[3]!.date, "Feb 18");
  assert.equal(
    badgeTitle({ id: "x", title: "Bench press Silver I", detail: "80 kg × 8 for 2 sessions", date: null, marker: "strength" }, null),
    "Bench press Silver I",
  );
});

test("rings: 28-day counts as n/m, falls back to % for old bodies, skips empty", () => {
  assert.deepEqual(ringsV3(d35.adherence).map((r) => [r.label, r.value, r.pct]), [
    ["Sessions", "12/16", 75],
    ["Check-ins", "21/28", 75],
    ["Fuel", "10/20", 50],
  ]);
  assert.deepEqual(ringsV3({ ...d35.adherence, counts: undefined }).map((r) => r.value), ["75%", "75%", "50%"]);
  const none = { score: 0, training: null, fuel: null, checkIn: null, counts: { training: { done: 0, planned: 0 }, fuel: null, checkIn: { days: 0, of: 0 } } };
  assert.deepEqual(ringsV3(none), []);
  assert.deepEqual(ringsV3(null), []);
});

test("calibrating: the firms-up note moves into the (i) sheet", () => {
  const body = responseOf(fixtureInput({}, "2026-11-11"));
  const v = view(body);
  assert.equal(v.status.label, "Learning your pace");
  assert.match(chartInfoText(v), /^Estimate firms up after two weeks of weigh-ins\./);
  assert.match(chartInfoText(v35), /^Lime = your weigh-in trend/);
});

test("no goal weight (no target): no ring, no tiles, compact line falls back to the headline", () => {
  const body = responseOf(fixtureInput({ targetWeightKg: null }));
  const v = view(body);
  const h = goalHeroV3(body, v);
  assert.equal(h.pct, null);
  assert.equal(h.title, "No goal weight yet");
  assert.equal(h.chip, "Lose fat");
  assert.equal(statTilesV3(body, v), null);
  assert.deepEqual(goalCompact(body, v), { line: "No goal weight yet", date: null });
});

test("compact tile/row: target · date", () => {
  assert.deepEqual(goalCompact(d35, v35), { line: "75 kg · Feb 18", date: "Feb 18" });
  assert.deepEqual(goalCompact(null, view(null)), { line: "No goal yet", date: null });
});

test("goal copy is short: every visible line ≤ 6 words", () => {
  for (const line of GOAL_COPY) assert.ok(line.split(/\s+/).length <= 6, line);
});
