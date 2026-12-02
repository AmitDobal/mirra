import assert from "node:assert/strict";
import { test } from "node:test";

import { planChatCopy as l } from "../../../content/plan-chat.ts";
import type { ReviseItem } from "../../../lib/api/coach-revise.ts";
import {
  buildProposalGroups,
  goalImpactLine,
  impactChip,
  partOfItem,
  previewReplyText,
  stripPreviewPrefix,
} from "./proposal-model.ts";

const base = { tags: [] as string[], reason: null };
const push = { workoutId: "w1", dayLabel: "Thu · Push day" };
const dips = { name: "Tricep Dips", sets: 3, reps: "8-10", canonicalId: "dip" };
const skull = { name: "Skull Crusher", sets: 3, reps: "8-10", canonicalId: "skull_crusher" };
const wrap = { name: "Chicken Caesar wrap", kcal: 640, proteinG: 30, carbsG: 70, fatG: 22 };
const bowl = { name: "Paneer rice bowl", kcal: 610.4, proteinG: 42, carbsG: 50, fatG: 20 };

const part = (item: ReviseItem) => partOfItem(item, l);

test("session_minutes: 45 → 30 min number cards, dropped moves become − chips (s65)", () => {
  const p = part({ ...base, id: "s", kind: "session_minutes", before: 45, after: 30, droppedExercises: ["Plank"] });
  assert.equal(p.pairs.length, 1);
  const pair = p.pairs[0]!;
  assert.deepEqual(pair.before, { value: "45", unit: "min", caption: null, big: true });
  assert.deepEqual(pair.after, { value: "30", unit: "min", caption: null, big: true });
  assert.equal(pair.a11y, "45 min to 30 min");
  assert.deepEqual(p.removed, [{ key: "s:drop:0", label: "Plank" }]);
});

test("meal_swap: kcal number cards with meal name captions and slot label", () => {
  const p = part({
    ...base,
    id: "meal:lunch",
    kind: "meal_swap",
    slot: "lunch",
    before: wrap,
    after: bowl,
    delta: { kcal: -30, proteinG: 12, carbsG: -20, fatG: -2 },
  });
  const pair = p.pairs[0]!;
  assert.equal(pair.label, "Lunch");
  assert.deepEqual(pair.before, { value: "640", unit: "kcal", caption: "Chicken Caesar wrap", big: true });
  assert.deepEqual(pair.after, { value: "610", unit: "kcal", caption: "Paneer rice bowl", big: true });
  assert.match(pair.a11y, /^Lunch: Chicken Caesar wrap 640 kcal to Paneer rice bowl 610 kcal$/);
});

test("meal_add is a lone lime card; meal_remove is a − chip with slot", () => {
  const add = part({ ...base, id: "a", kind: "meal_add", slot: "snack", after: bowl });
  assert.equal(add.pairs[0]?.before, null);
  assert.equal(add.pairs[0]?.after.value, "610");
  const rm = part({ ...base, id: "r", kind: "meal_remove", slot: "dinner", before: wrap });
  assert.deepEqual(rm, { pairs: [], removed: [{ key: "r", label: "Dinner · Chicken Caesar wrap" }] });
});

test("exercise swap / add / remove use names as text cards and − chips", () => {
  const swap = part({ ...base, ...push, id: "x", kind: "exercise_swap", before: dips, after: skull });
  assert.deepEqual(swap.pairs[0]?.before, { value: "Tricep Dips", unit: null, caption: "3×8-10", big: false });
  assert.equal(swap.pairs[0]?.after.value, "Skull Crusher");
  const add = part({ ...base, ...push, id: "y", kind: "exercise_add", after: skull, position: 2 });
  assert.equal(add.pairs[0]?.before, null);
  const rm = part({ ...base, ...push, id: "z", kind: "exercise_remove", before: dips });
  assert.deepEqual(rm.removed, [{ key: "z", label: "Tricep Dips" }]);
});

test("meals_per_day pluralizes the unit; schedule move shows day cards (AMI-173 day moves)", () => {
  const meals = part({ ...base, id: "m", kind: "meals_per_day", before: 1, after: 4 });
  assert.equal(meals.pairs[0]?.before?.unit, "meal");
  assert.equal(meals.pairs[0]?.after.unit, "meals");
  const move = part({
    ...base,
    id: "mv",
    kind: "schedule_day_move",
    workoutId: "w1",
    title: "Push Day",
    fromDate: "2026-11-04",
    toDate: "2026-11-05",
    fromLabel: "Wed",
    toLabel: "Thu",
  });
  assert.deepEqual(move.pairs[0]?.before, { value: "Wed", unit: null, caption: "Push Day", big: true });
  assert.equal(move.pairs[0]?.after.value, "Thu");
});

test("prefs: avoid / equipment_remove become − chips, others a lime card; empty → nothing", () => {
  const avoid = part({ ...base, id: "p", kind: "pref", op: "avoid", label: "Avoid", items: ["dairy", "eggs"] });
  assert.deepEqual(avoid.removed.map((r) => r.label), ["dairy", "eggs"]);
  const prefer = part({ ...base, id: "q", kind: "pref", op: "prefer", label: "Prefer", items: ["bench press"] });
  assert.deepEqual(prefer.pairs[0]?.after, { value: "bench press", unit: null, caption: "Prefer", big: false });
  assert.deepEqual(part({ ...base, id: "e", kind: "pref", op: "diet_tag", label: "Diet", items: [] }), {
    pairs: [],
    removed: [],
  });
});

test("multi-intent message: groups in s65 order with the workout day subtitle", () => {
  const groups = buildProposalGroups(
    {
      items: [
        { ...base, id: "p", kind: "pref", op: "avoid", label: "Avoid", items: ["dairy"] },
        { ...base, id: "meal", kind: "meal_add", slot: "snack", after: bowl },
        { ...base, ...push, id: "x", kind: "exercise_swap", before: dips, after: skull },
        { ...base, id: "s", kind: "session_minutes", before: 45, after: 30, droppedExercises: [] },
      ],
      changes: [],
    },
    l,
  );
  assert.deepEqual(
    groups.map((g) => [g.title, g.subtitle, g.pairs.length, g.removed.length]),
    [
      ["WORKOUT", "Thu · Push day", 2, 0],
      ["MEAL", null, 1, 0],
      ["PREFERENCES", null, 0, 1],
    ],
  );
});

test("legacy changes: structured, arrow summary and summary-only all render", () => {
  const groups = buildProposalGroups(
    {
      changes: [
        { kind: "workout_minutes", summary: "x", before: "45", after: "30" },
        { kind: "schedule_move", summary: "Push on Wed → Push on Thu" },
        { kind: "foods_avoid", summary: "Avoid dairy" },
      ],
    },
    l,
  );
  assert.deepEqual(
    groups.map((g) => g.area),
    ["workout", "meal", "schedule"],
  );
  assert.equal(groups[0]?.pairs[0]?.before?.big, true);
  assert.equal(groups[2]?.pairs[0]?.after.value, "Push on Thu");
  assert.equal(groups[1]?.pairs[0]?.before, null);
  assert.deepEqual(buildProposalGroups({ items: [], changes: [] }, l), []);
});

test("impact chip: same ETA → Still, shift → Now + new date, stall → Goal stalls, none → null", () => {
  assert.equal(impactChip({ line: "Keeps you on track for around Feb 18", etaDeltaDays: 0 }, l), "Still Feb 18");
  assert.equal(
    impactChip({ line: "Pushes your estimate 2 weeks later, to around Mar 3", etaDeltaDays: 14 }, l),
    "Now Mar 3",
  );
  assert.equal(impactChip({ line: "This would stall your estimate. Around Feb 18 holds.", etaDeltaDays: null }, l), "Goal stalls");
  assert.equal(impactChip({ line: "No date here", etaDeltaDays: 0 }, l), null);
  assert.equal(impactChip({ line: "  ", etaDeltaDays: 0 }, l), null);
  assert.equal(impactChip(null, l), null);
  assert.equal(goalImpactLine({ line: " Keeps you on track " }), "Keeps you on track");
});

test("preview reply never says Done before apply; plain replies pass through", () => {
  assert.equal(previewReplyText("Done, swapped.", true, l.preview), l.preview);
  assert.equal(previewReplyText("Preview: say more", false, l.preview), "say more");
  assert.equal(stripPreviewPrefix("preview:  hi"), "hi");
});

test("very long names stay single values (the card clips them, the model does not crash)", () => {
  const long = "x".repeat(400);
  const p = part({ ...base, id: "a", kind: "meal_add", slot: "lunch", after: { ...bowl, name: long } });
  assert.equal(p.pairs[0]?.after.caption, long);
});
